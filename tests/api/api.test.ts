import { randomUUID } from "node:crypto"
import { beforeAll, describe, expect, it } from "vitest"
import { daysFromNow, newAdmin, newUser, ok, service, stack, type Actor } from "../db/helpers"
import { BASE, CRON_SECRET } from "./setup"

const token = async (actor: Actor) => (await actor.db.auth.getSession()).data.session!.access_token

async function call(method: string, path: string, actor?: Actor, payload?: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(`${BASE}/api/v1${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-real-ip": randomUUID(),
      ...(actor ? { Authorization: `Bearer ${await token(actor)}` } : {}),
      ...headers,
    },
    body: payload === undefined ? undefined : typeof payload === "string" ? payload : JSON.stringify(payload),
  })
  const json = (await response.json()) as { data?: never; error?: { code: string; fields?: Record<string, string> } }
  return { status: response.status, data: json.data as never, error: json.error }
}

let admin: Actor, operator: Actor, traveller: Actor, stranger: Actor
let tripId: string, slug: string, departureId: string, bookingId: string
let places: { destinations: { id: number; slug: string }[]; cities: { id: number; slug: string }[] }

const tripInput = () => ({
  destinationId: places.destinations.find((d) => d.slug === "jibhi")!.id,
  title: "Jibhi Riverside Weekend",
  description: "Three days by the river in Jibhi with a homestay and meals.",
  category: "weekend", effort: "easy", durationDays: 3, durationNights: 2, groupSizeMax: 12,
  cancellationPolicy: "Full refund until 10 days before.",
  days: [{ title: "Drive in" }, { title: "Waterfall walk" }],
  images: [{ url: "/favicon.png", alt: "Jibhi" }],
  inclusions: [{ kind: "stay", included: true }, { kind: "meals", included: true }],
  rooms: [{ name: "Triple", extraPrice: 500 }],
})

const request = (seats = 1) => ({
  departureId, phone: "9876543210", requestKey: randomUUID(), expectedTotal: 5400 * seats, expectedDate: daysFromNow(40),
  travellers: Array.from({ length: seats }, () => ({
    fullName: "Asha Rao", age: 24, emergencyName: "Meera Rao", emergencyPhone: "9876500000", consent: true,
  })),
})

beforeAll(async () => {
  admin = await newAdmin()
  operator = await newUser("Host Person")
  traveller = await newUser("Asha Rao")
  stranger = await newUser("Stranger")
  places = (await call("GET", "/places")).data
})

describe("operator onboarding and listing", () => {
  it("requires signing in and accepting terms", async () => {
    expect((await call("GET", "/me")).status).toBe(401)
    const refused = await call("POST", "/operator", operator, { name: "River Trails", phone: "9999999999", email: "h@example.test", acceptTerms: false })
    expect(refused.status).toBe(422)
    expect(refused.error?.fields).toHaveProperty("acceptTerms")
  })

  it("lists a trip, which stays hidden until both approvals", async () => {
    const applied = await call("POST", "/operator", operator, { name: "River Trails", phone: "9999999999", email: "host@example.test", acceptTerms: true })
    expect(applied.status).toBe(201)
    const operatorId = (applied.data as { id: string }).id

    const created = await call("POST", "/operator/trips", operator, tripInput())
    expect(created.status).toBe(201)
    ;({ id: tripId, slug } = created.data as { id: string; slug: string })

    expect((await call("POST", `/operator/trips/${tripId}/submit`, operator)).error?.code).toBe("trip_incomplete")
    const departure = await call("POST", `/operator/trips/${tripId}/departures`, operator, {
      cityId: places.cities.find((c) => c.slug === "delhi")!.id, startDate: daysFromNow(40), price: 6000,
      discountPercent: 10, capacity: 4, pickupPoint: "Majnu ka Tilla",
    })
    departureId = (departure.data as { id: string }).id
    expect((await call("POST", `/operator/trips/${tripId}/submit`, operator)).status).toBe(201)
    expect((await call("GET", `/trips/${slug}`)).status).toBe(404)

    const early = await call("POST", `/admin/trips/${tripId}/review`, admin, { approve: true })
    expect(early.error?.code).toBe("operator_not_verified")
    expect((await call("POST", `/admin/operators/${operatorId}/status`, admin, { status: "verified" })).status).toBe(201)
    expect((await call("POST", `/admin/trips/${tripId}/review`, admin, { approve: true })).status).toBe(201)
    expect((await call("GET", `/trips/${slug}`)).status).toBe(200)
  })

  it("keeps admin and operator areas closed to others", async () => {
    expect((await call("GET", "/admin/queue", operator)).status).toBe(403)
    expect((await call("POST", `/admin/trips/${tripId}/suspend`, traveller, { reason: "x" })).status).toBe(403)
    expect((await call("GET", "/operator/trips", traveller)).status).toBe(403)
    expect((await call("GET", "/operator/trips/not-an-id", operator)).status).toBe(404)
  })

  it("refuses direct edits of a live trip and photo links from elsewhere", async () => {
    expect((await call("PATCH", `/operator/trips/${tripId}`, operator, { title: "Changed title" })).status).toBe(409)
    const foreign = await call("POST", "/operator/trips", operator, { ...tripInput(), images: [{ url: "https://evil.example/x.jpg" }] })
    expect(foreign.status).toBe(422)
    const extra = await call("POST", "/operator/trips", operator, { ...tripInput(), status: "approved" })
    expect(extra.status).toBe(422)
  })

  it("signs uploads for operators only", async () => {
    const signed = await call("POST", "/uploads/sign", operator, { purpose: "trip-photo" })
    expect((signed.data as { fields: { folder: string; signature: string } }).fields.signature).toMatch(/^[0-9a-f]{40}$/)
    expect((await call("POST", "/uploads/sign", traveller, { purpose: "trip-photo" })).status).toBe(403)
  })
})

describe("search", () => {
  it("finds the trip by place, city and discounted price", async () => {
    const hit = await call("GET", "/trips?destination=jibhi&city=delhi&maxPrice=5400")
    const trips = (hit.data as { trips: { trip_id: string; final_price: number }[] }).trips
    expect(trips.find((t) => t.trip_id === tripId)?.final_price).toBe(5400)
    const miss = await call("GET", "/trips?destination=jibhi&maxPrice=5000")
    expect((miss.data as { trips: { trip_id: string }[] }).trips.map((t) => t.trip_id)).not.toContain(tripId)
  })

  it("rejects nonsense filters", async () => {
    expect((await call("GET", "/trips?maxPrice=-4")).status).toBe(422)
    expect((await call("GET", "/trips?from=2027-02-30")).status).toBe(422)
  })
})

describe("booking", () => {
  it("validates the request", async () => {
    expect((await call("POST", "/bookings", undefined, request())).status).toBe(401)
    expect((await call("POST", "/bookings", traveller, "{not json")).status).toBe(400)
    const bad = await call("POST", "/bookings", traveller, { ...request(), phone: "abc", total: 1 })
    expect(bad.status).toBe(422)
    const cross = await call("POST", "/bookings", traveller, request(), { Origin: "https://evil.example" })
    expect(cross.status).toBe(201) // bearer requests carry no ambient credentials
    bookingId = (cross.data as { id: string }).id
  })

  it("shows the booking to the two parties only", async () => {
    const mine = await call("GET", `/bookings/${bookingId}`, traveller)
    expect(mine.data).toMatchObject({ status: "requested", total: 5400, seats: 1 })
    expect((await call("GET", `/bookings/${bookingId}`, stranger)).status).toBe(404)
    expect((await call("POST", `/bookings/${bookingId}/cancel`, stranger, {})).status).toBe(403)
    const theirs = await call("GET", "/operator/bookings", operator)
    expect((theirs.data as { id: string }[]).map((b) => b.id)).toContain(bookingId)
  })

  it("is accepted by the operator and emails both sides", async () => {
    expect((await call("POST", `/operator/bookings/${bookingId}/decline`, operator, {})).status).toBe(422)
    expect((await call("POST", `/operator/bookings/${bookingId}/accept`, operator)).data).toMatchObject({ status: "accepted" })
    const mail = await (await fetch(`${stack.url.replace(/:\d+$/, ":54324")}/api/v1/messages?limit=50`)).json()
    const subjects = (mail as { messages: { Subject: string }[] }).messages.map((m) => m.Subject).join("\n")
    expect(subjects).toContain(": requested")
    expect(subjects).toContain(": accepted")
  })

  it("can be cancelled by the traveller", async () => {
    expect((await call("POST", `/bookings/${bookingId}/cancel`, traveller, {})).data).toMatchObject({ status: "cancelled" })
    const seats = ok(await service.from("departures").select("seats_taken").eq("id", departureId).single())
    expect(seats!.seats_taken).toBe(0)
  })
})

describe("other endpoints", () => {
  it("saves and removes a wishlist entry", async () => {
    await call("PUT", `/wishlist/${tripId}`, traveller)
    await call("PUT", `/wishlist/${tripId}`, traveller)
    expect((await call("GET", "/wishlist", traveller)).data).toHaveLength(1)
    await call("DELETE", `/wishlist/${tripId}`, traveller)
    expect((await call("GET", "/wishlist", traveller)).data).toHaveLength(0)
  })

  it("accepts contact messages and limits repeats from one address", async () => {
    const message = { name: "Ravi", email: "ravi@example.test", subject: "Question", message: "Is this trip good for solo travellers?" }
    const headers = { "x-real-ip": `test-${randomUUID()}` }
    const statuses: number[] = []
    for (let i = 0; i < 6; i++) statuses.push((await call("POST", "/contact", undefined, message, headers)).status)
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429])
  })

  it("protects the scheduled job", async () => {
    expect((await fetch(`${BASE}/api/jobs/bookings`)).status).toBe(401)
    const allowed = await fetch(`${BASE}/api/jobs/bookings`, { headers: { Authorization: `Bearer ${CRON_SECRET}` } })
    expect(allowed.status).toBe(200)
  })
})
