import { beforeAll, describe, expect, it } from "vitest"
import { anon, bookingArgs, daysFromNow, liveTrip, newAdmin, newUser, ok, service, type Actor } from "./helpers"

let admin: Actor
beforeAll(async () => { admin = await newAdmin() })

const seats = async (id: string) =>
  ok(await service.from("departures").select("seats_taken").eq("id", id).single())!.seats_taken

describe("booking", () => {
  it("computes the price on the server and keeps it after a price change", async () => {
    const { departureId, operator } = await liveTrip(admin, { price: 4999, discount: 20 })
    const traveller = await newUser()
    const id = ok(await traveller.db.rpc("create_booking", bookingArgs(departureId, 2, { total: 3999, date: daysFromNow(30) }))) as string
    ok(await operator.db.from("departures").update({ price: 9000 }).eq("id", departureId))
    expect(ok(await traveller.db.from("bookings").select("total, unit_price, status").eq("id", id).single()))
      .toEqual({ total: 7998, unit_price: 4999, status: "requested" })
  })

  it("creates one booking for a repeated submit and blocks duplicates", async () => {
    const { departureId } = await liveTrip(admin)
    const traveller = await newUser()
    const args = bookingArgs(departureId)
    const [first, second] = await Promise.all([traveller.db.rpc("create_booking", args), traveller.db.rpc("create_booking", args)])
    expect(ok(first)).toBe(ok(second))
    expect((await traveller.db.rpc("create_booking", bookingArgs(departureId))).error?.message).toBe("already_requested")
  })

  it("never accepts more seats than the departure has", async () => {
    const { departureId, operator } = await liveTrip(admin, { capacity: 3 })
    const ids: string[] = []
    for (let i = 0; i < 6; i++) {
      ids.push(ok(await (await newUser()).db.rpc("create_booking", bookingArgs(departureId))) as string)
    }
    const results = await Promise.all(ids.map((id) => operator.db.rpc("respond_booking", { p_booking: id, p_accept: true })))
    expect(results.filter((r) => !r.error)).toHaveLength(3)
    expect(results.filter((r) => r.error).map((r) => r.error!.message)).toEqual(Array(3).fill("not_enough_seats"))
    expect(await seats(departureId)).toBe(3)
  })

  it("releases seats on cancel and records every step", async () => {
    const { departureId, operator } = await liveTrip(admin)
    const traveller = await newUser()
    const id = ok(await traveller.db.rpc("create_booking", bookingArgs(departureId, 2))) as string
    ok(await operator.db.rpc("respond_booking", { p_booking: id, p_accept: true }))
    expect(await seats(departureId)).toBe(2)
    ok(await traveller.db.rpc("cancel_booking", { p_booking: id }))
    expect(await seats(departureId)).toBe(0)
    const events = ok(await traveller.db.from("booking_events").select("to_status").eq("booking_id", id).order("id"))
    expect(events!.map((e) => e.to_status)).toEqual(["requested", "accepted", "cancelled"])
    expect((await operator.db.rpc("respond_booking", { p_booking: id, p_accept: true })).error?.message).toBe("not_allowed")
  })

  it("requires a reason to decline", async () => {
    const { departureId, operator } = await liveTrip(admin)
    const id = ok(await (await newUser()).db.rpc("create_booking", bookingArgs(departureId))) as string
    expect((await operator.db.rpc("respond_booking", { p_booking: id, p_accept: false })).error?.message).toBe("reason_required")
    expect(ok(await operator.db.rpc("respond_booking", { p_booking: id, p_accept: false, p_reason: "Full" }))).toBe("declined")
  })

  it("rejects bad requests and leaves nothing behind", async () => {
    const { departureId, operator } = await liveTrip(admin, { capacity: 2 })
    const traveller = await newUser()
    const attempt = async (args: ReturnType<typeof bookingArgs>) =>
      (await traveller.db.rpc("create_booking", args)).error?.message
    expect(await attempt(bookingArgs(departureId, 3))).toBe("not_enough_seats")
    expect(await attempt({ ...bookingArgs(departureId, 2), p_travellers: [] })).toBe("travellers_mismatch")
    const noConsent = bookingArgs(departureId)
    noConsent.p_travellers[0]!.consent = false
    expect(await attempt(noConsent)).toBe("consent_required")
    expect((await operator.db.rpc("create_booking", bookingArgs(departureId))).error?.message).toBe("own_trip")
    ok(await service.from("departures").update({ start_date: daysFromNow(-1) }).eq("id", departureId))
    expect(await attempt(bookingArgs(departureId))).toBe("departure_passed")
    expect(ok(await traveller.db.from("bookings").select("id"))).toEqual([])
  })

  it("stops an operator moving or cancelling a date that has requests", async () => {
    const { departureId, operator } = await liveTrip(admin)
    ok(await (await newUser()).db.rpc("create_booking", bookingArgs(departureId)))
    const move = await operator.db.from("departures").update({ start_date: daysFromNow(60) }).eq("id", departureId)
    expect(move.error?.message).toBe("departure_has_bookings")
    const cancel = await operator.db.from("departures").update({ status: "cancelled" }).eq("id", departureId)
    expect(cancel.error?.message).toBe("departure_has_bookings")
  })

  it("expires old requests, completes past trips and then allows one review", async () => {
    const { departureId, operator, tripId } = await liveTrip(admin)
    const traveller = await newUser("Asha Rao")
    const late = await newUser()
    const id = ok(await traveller.db.rpc("create_booking", bookingArgs(departureId))) as string
    const stale = ok(await late.db.rpc("create_booking", bookingArgs(departureId))) as string
    ok(await operator.db.rpc("respond_booking", { p_booking: id, p_accept: true }))
    ok(await service.from("bookings").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("id", stale))
    expect((await operator.db.rpc("respond_booking", { p_booking: stale, p_accept: true })).error?.message).toBe("request_expired")
    ok(await service.from("departures").update({ start_date: daysFromNow(-10) }).eq("id", departureId))
    ok(await service.rpc("run_booking_jobs"))
    const status = async (b: string) => ok(await service.from("bookings").select("status").eq("id", b).single())!.status
    expect([await status(id), await status(stale)]).toEqual(["completed", "expired"])

    ok(await traveller.db.rpc("add_review", { p_booking: id, p_rating: 4, p_body: "Good trip" }))
    expect((await traveller.db.rpc("add_review", { p_booking: id, p_rating: 5, p_body: "Again" })).error).not.toBeNull()
    expect(ok(await anon().from("reviews").select("author_name, rating").eq("trip_id", tripId)))
      .toEqual([{ author_name: "Asha", rating: 4 }])
  })

  it("keeps the live version while a revision waits for approval", async () => {
    const { tripId, operator } = await liveTrip(admin)
    ok(await operator.db.rpc("propose_revision", { p_trip: tripId, p_changes: { title: "Manali Snow Weekender" } }))
    const title = async () => ok(await anon().from("trips").select("title").eq("id", tripId).single())!.title
    expect(await title()).toBe("Manali Weekender")
    const revision = ok(await admin.db.from("trip_private").select("revision_id").eq("trip_id", tripId).single())!.revision_id
    ok(await admin.db.rpc("review_revision", { p_trip: tripId, p_revision: revision, p_approve: true }))
    expect(await title()).toBe("Manali Snow Weekender")
    expect((await operator.db.rpc("propose_revision", { p_trip: tripId, p_changes: { status: "approved" } })).error?.message)
      .toBe("unknown_field")
  })
})
