import { beforeAll, describe, expect, it } from "vitest"
import { anon, bookingArgs, completeTrip, liveTrip, newAdmin, newOperator, newTrip, newUser, ok, service, type Actor } from "./helpers"

let admin: Actor, traveller: Actor, other: Actor
let live: Awaited<ReturnType<typeof liveTrip>>
let rival: Awaited<ReturnType<typeof newOperator>>
let draftId: string, bookingId: string

beforeAll(async () => {
  admin = await newAdmin()
  traveller = await newUser("Asha Rao")
  other = await newUser("Other Person")
  live = await liveTrip(admin)
  rival = await newOperator(admin)
  draftId = await newTrip(rival)
  bookingId = ok(await traveller.db.rpc("create_booking", bookingArgs(live.departureId))) as string
  ok(await service.from("contact_messages").insert({ name: "Someone", email: "a@b.test", subject: "Hi", message: "A private message" }))
})

const rows = async (query: PromiseLike<{ data: unknown; error: unknown }>) => {
  const { data, error } = await query
  return error ? [] : (data as unknown[])
}

describe("signed out visitor", () => {
  it("sees live trips and not drafts", async () => {
    const seen = (await rows(anon().from("trips").select("id"))) as { id: string }[]
    expect(seen.map((t) => t.id)).toContain(live.tripId)
    expect(seen.map((t) => t.id)).not.toContain(draftId)
  })

  it.each(["profiles", "bookings", "booking_travellers", "booking_events", "contact_messages",
    "audit_log", "trip_private", "wishlists", "rate_limits"])("cannot read %s", async (table) => {
    // A permission error, not merely an empty result, which an empty table would also give.
    expect((await anon().from(table).select("*")).error?.message).toMatch(/permission denied/)
  })

  it.each(["profiles", "operators", "trips", "departures", "bookings", "reviews", "contact_messages"])(
    "cannot delete from %s", async (table) => {
      const { error } = await anon().from(table).delete().not("id", "is", null)
      expect(error?.message).toMatch(/permission denied/)
    })

  it("cannot read operator private columns", async () => {
    const { error } = await anon().from("operators").select("support_email")
    expect(error?.message).toMatch(/permission denied/)
  })

  it("cannot call booking or admin functions", async () => {
    for (const [fn, args] of [
      ["create_booking", bookingArgs(live.departureId)],
      ["review_trip", { p_trip: draftId, p_approve: true }],
      ["run_booking_jobs", {}],
      ["check_rate_limit", { p_key: "x", p_limit: 1, p_window_seconds: 60 }],
    ] as const) {
      expect((await anon().rpc(fn, args)).error?.message, fn).toMatch(/permission denied/)
    }
  })
})

describe("traveller", () => {
  it("cannot become admin, at signup or later", async () => {
    const sneaky = await newUser("Sneaky", { role: "admin" })
    expect(ok(await sneaky.db.from("profiles").select("role").single())).toEqual({ role: "traveller" })
    const { error } = await sneaky.db.from("profiles").update({ role: "admin" }).eq("id", sneaky.id)
    expect(error?.message).toMatch(/permission denied/)
  })

  it("sees only their own profile and bookings", async () => {
    expect(await rows(other.db.from("profiles").select("id"))).toEqual([{ id: other.id }])
    expect(await rows(other.db.from("bookings").select("id"))).toEqual([])
    expect(await rows(other.db.from("booking_travellers").select("id"))).toEqual([])
    expect(await rows(traveller.db.from("bookings").select("id"))).toEqual([{ id: bookingId }])
  })

  it("cannot write a booking directly or act on someone else's", async () => {
    const direct = await traveller.db.from("bookings").update({ status: "accepted" }).eq("id", bookingId)
    expect(direct.error?.message).toMatch(/permission denied/)
    expect((await other.db.rpc("cancel_booking", { p_booking: bookingId })).error?.message).toBe("forbidden")
    expect((await traveller.db.rpc("respond_booking", { p_booking: bookingId, p_accept: true })).error?.message).toBe("forbidden")
  })

  it("cannot review without a completed trip", async () => {
    const { error } = await traveller.db.rpc("add_review", { p_booking: bookingId, p_rating: 5, p_body: "Great" })
    expect(error?.message).toBe("not_allowed")
  })

  it("cannot read contact messages or admin notes", async () => {
    expect(await rows(traveller.db.from("contact_messages").select("*"))).toEqual([])
    expect(await rows(traveller.db.from("trip_private").select("*"))).toEqual([])
  })
})

describe("operator", () => {
  it("cannot approve their own trip", async () => {
    const direct = await rival.db.from("trips").update({ status: "approved" }).eq("id", draftId)
    expect(direct.error?.message).toMatch(/permission denied/)
    const insert = await rival.db.from("trips").insert({ operator_id: rival.operatorId, status: "approved" })
    expect(insert.error?.message).toMatch(/permission denied/)
    expect((await rival.db.rpc("review_trip", { p_trip: draftId, p_approve: true })).error?.message).toBe("forbidden")
  })

  it("cannot verify themselves", async () => {
    const { error } = await rival.db.from("operators").update({ status: "verified" }).eq("id", rival.operatorId)
    expect(error?.message).toMatch(/permission denied/)
  })

  it("cannot touch another operator's trip, departures or bookings", async () => {
    await rival.db.from("departures").update({ price: 1 }).eq("id", live.departureId)
    expect(ok(await service.from("departures").select("price").eq("id", live.departureId).single())).toEqual({ price: 5000 })
    const day = await rival.db.from("trip_days").insert({ trip_id: live.tripId, day_number: 2, title: "Hijack" })
    expect(day.error?.message).toMatch(/row-level security/)
    expect(await rows(rival.db.from("bookings").select("id"))).toEqual([])
    expect((await rival.db.rpc("respond_booking", { p_booking: bookingId, p_accept: true })).error?.message).toBe("forbidden")
  })

  it("cannot edit live content directly or change the seat count", async () => {
    await live.operator.db.from("trips").update({ title: "Changed while live" }).eq("id", live.tripId)
    expect(ok(await service.from("trips").select("title").eq("id", live.tripId).single())).toEqual({ title: "Manali Weekender" })
    const seats = await live.operator.db.from("departures").update({ seats_taken: 0 }).eq("id", live.departureId)
    expect(seats.error?.message).toMatch(/permission denied/)
  })

  it("sees the travellers on their own trip", async () => {
    expect(await rows(live.operator.db.from("booking_travellers").select("full_name"))).toEqual([{ full_name: "Traveller 1" }])
  })

  it("cannot have a trip approved before being verified", async () => {
    const pending = await newOperator(admin, { verified: false })
    const trip = await newTrip(pending)
    await completeTrip(pending, trip)
    ok(await pending.db.rpc("submit_trip", { p_trip: trip }))
    expect((await admin.db.rpc("review_trip", { p_trip: trip, p_approve: true })).error?.message).toBe("operator_not_verified")
  })

  it("is hidden from the public until verified", async () => {
    const pending = await newOperator(admin, { verified: false })
    expect(await rows(anon().from("operators").select("id").eq("id", pending.operatorId))).toEqual([])
  })
})
