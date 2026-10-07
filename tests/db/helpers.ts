import { execFileSync } from "node:child_process"
import { randomUUID } from "node:crypto"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"

/** Connection details of the local Supabase stack. Refuses anything that is not local. */
function localStack() {
  const out = execFileSync("npx", ["supabase", "status", "-o", "env"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  const env = Object.fromEntries(
    out.split("\n").flatMap((line) => {
      const match = /^([A-Z_]+)="(.*)"$/.exec(line.trim())
      return match ? [[match[1], match[2]]] : []
    }),
  )
  const url = env.API_URL!
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error("Database tests only run against a local stack")
  return { url, anon: env.ANON_KEY!, service: env.SERVICE_ROLE_KEY!, db: env.DB_URL! }
}

export const stack = localStack()
const options = { auth: { persistSession: false, autoRefreshToken: false } }
export const anon = () => createClient(stack.url, stack.anon, options)
export const service = createClient(stack.url, stack.service, options)

export type Actor = { id: string; db: SupabaseClient }

export async function newUser(name = "Test Person", metadata: Record<string, unknown> = {}): Promise<Actor> {
  const email = `${randomUUID()}@example.test`
  const password = randomUUID()
  const created = await service.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: name, ...metadata },
  })
  if (created.error) throw created.error
  const db = anon()
  const signedIn = await db.auth.signInWithPassword({ email, password })
  if (signedIn.error) throw signedIn.error
  return { id: created.data.user.id, db }
}

export async function newAdmin() {
  const admin = await newUser("Admin")
  ok(await service.from("profiles").update({ role: "admin" }).eq("id", admin.id))
  return admin
}

export function ok<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data
}

export function daysFromNow(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)
}

export async function newOperator(admin: Actor, { verified = true } = {}) {
  const owner = await newUser("Operator Owner")
  const slug = `op-${randomUUID().slice(0, 8)}`
  const id = ok(await owner.db.rpc("apply_operator", {
    p_name: "Test Operator", p_slug: slug, p_about: "About", p_phone: "9999999999",
    p_email: "op@example.test", p_terms_version: "2026-09",
  })) as string
  if (verified) ok(await admin.db.rpc("set_operator_status", { p_operator: id, p_status: "verified" }))
  return { ...owner, operatorId: id }
}

export async function newTrip(operator: Actor & { operatorId: string }) {
  const destination = ok(await operator.db.from("destinations").select("id").eq("slug", "manali").single())
  // Operators create drafts directly; row level security checks ownership.
  const slug = `trip-${randomUUID().slice(0, 8)}`
  const trip = ok(await operator.db.from("trips").insert({
    operator_id: operator.operatorId, destination_id: destination!.id, slug, title: "Manali Weekender",
    description: "A four day group trip to Manali with stay and meals.", category: "mountains",
    duration_days: 4, duration_nights: 3, cancellation_policy: "Full refund 15 days before.",
  }).select("id").single())
  return trip!.id as string
}

export async function completeTrip(operator: Actor, tripId: string, { capacity = 10, price = 5000, discount = 0 } = {}) {
  ok(await operator.db.from("trip_days").insert({ trip_id: tripId, day_number: 1, title: "Arrive" }))
  ok(await operator.db.from("trip_images").insert({ trip_id: tripId, url: "/x.jpg" }))
  ok(await operator.db.from("trip_inclusions").insert({ trip_id: tripId, kind: "stay" }))
  const city = ok(await operator.db.from("cities").select("id").eq("slug", "delhi").single())
  const departure = ok(await operator.db.from("departures").insert({
    trip_id: tripId, city_id: city!.id, start_date: daysFromNow(30), price, discount_percent: discount,
    capacity, pickup_point: "Kashmere Gate",
  }).select("id").single())
  return departure!.id as string
}

export async function liveTrip(admin: Actor, options?: Parameters<typeof completeTrip>[2]) {
  const operator = await newOperator(admin)
  const tripId = await newTrip(operator)
  const departureId = await completeTrip(operator, tripId, options)
  ok(await operator.db.rpc("submit_trip", { p_trip: tripId }))
  ok(await admin.db.rpc("review_trip", { p_trip: tripId, p_approve: true }))
  return { operator, tripId, departureId }
}

export function bookingArgs(departureId: string, seats = 1, expected = { total: 5000, date: daysFromNow(30) }) {
  return {
    p_expected_total: expected.total * seats, p_expected_date: expected.date,
    p_departure: departureId, p_seats: seats, p_room: null, p_phone: "9876543210", p_key: randomUUID(),
    p_travellers: Array.from({ length: seats }, (_, i) => ({
      full_name: `Traveller ${i + 1}`, age: 25, emergency_name: "Parent", emergency_phone: "9876500000", consent: true,
    })),
  }
}
