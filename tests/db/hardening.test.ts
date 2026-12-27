import { execFileSync } from "node:child_process"
import { beforeAll, describe, expect, it } from "vitest"
import { anon, bookingArgs, daysFromNow, liveTrip, newAdmin, newOperator, newTrip, newUser, ok, service, type Actor } from "./helpers"

let admin: Actor
beforeAll(async () => { admin = await newAdmin() })

const sql = (query: string) =>
  execFileSync("docker", ["exec", "supabase_db_tracoit", "psql", "-U", "postgres", "-tAc", query], { encoding: "utf8" }).trim()

describe("revisions", () => {
  it("cannot be swapped after the admin has read one", async () => {
    const { tripId, operator } = await liveTrip(admin)
    ok(await operator.db.rpc("propose_revision", { p_trip: tripId, p_changes: { title: "Harmless fix" } }))
    const seen = ok(await admin.db.from("trip_private").select("revision_id").eq("trip_id", tripId).single())!.revision_id
    ok(await operator.db.rpc("propose_revision", { p_trip: tripId, p_changes: { cancellation_policy: "No refunds, ever, at all." } }))
    const decision = await admin.db.rpc("review_revision", { p_trip: tripId, p_revision: seen, p_approve: true })
    expect(decision.error?.message).toBe("revision_changed")
  })
})

describe("suspension", () => {
  it("declines open requests, blocks accepting and hides travellers from a suspended operator", async () => {
    const { tripId, departureId, operator } = await liveTrip(admin)
    const traveller = await newUser()
    const id = ok(await traveller.db.rpc("create_booking", bookingArgs(departureId))) as string
    ok(await admin.db.rpc("set_operator_status", { p_operator: operator.operatorId, p_status: "suspended", p_reason: "Fraud" }))
    expect((await operator.db.rpc("respond_booking", { p_booking: id, p_accept: true })).error?.message).toBe("not_allowed")
    expect(ok(await traveller.db.from("bookings").select("status").eq("id", id).single())).toEqual({ status: "declined" })
    expect(ok(await operator.db.from("booking_travellers").select("id"))).toEqual([])
    expect(ok(await anon().from("trips").select("id").eq("id", tripId))).toEqual([])
  })

  it("can be lifted by an admin only", async () => {
    const { tripId, operator } = await liveTrip(admin)
    ok(await admin.db.rpc("suspend_trip", { p_trip: tripId, p_reason: "Checking" }))
    expect((await operator.db.rpc("unsuspend_trip", { p_trip: tripId })).error?.message).toBe("forbidden")
    ok(await admin.db.rpc("unsuspend_trip", { p_trip: tripId }))
    ok(await operator.db.rpc("set_trip_paused", { p_trip: tripId, p_paused: false }))
  })
})

describe("concurrency and timing", () => {
  it("keeps one open request when many are sent at once", async () => {
    const { departureId } = await liveTrip(admin)
    const traveller = await newUser()
    await Promise.all(Array.from({ length: 8 }, () => traveller.db.rpc("create_booking", bookingArgs(departureId))))
    expect(ok(await traveller.db.from("bookings").select("id"))).toHaveLength(1)
  })

  it("refuses a changed price or date", async () => {
    const { departureId, operator } = await liveTrip(admin)
    const args = bookingArgs(departureId)
    ok(await operator.db.from("departures").update({ price: 90000 }).eq("id", departureId))
    expect((await (await newUser()).db.rpc("create_booking", args)).error?.message).toBe("price_changed")
  })

  it("refuses to accept after the departure date", async () => {
    const { departureId, operator } = await liveTrip(admin)
    const id = ok(await (await newUser()).db.rpc("create_booking", bookingArgs(departureId))) as string
    ok(await service.from("departures").update({ start_date: daysFromNow(-1) }).eq("id", departureId))
    expect((await operator.db.rpc("respond_booking", { p_booking: id, p_accept: true })).error?.message).toBe("departure_passed")
  })
})

describe("private and protected fields", () => {
  it("hides private operator columns from other signed-in users", async () => {
    await newOperator(admin)
    const stranger = await newUser()
    for (const column of ["support_email", "owner_id", "status_reason"]) {
      expect((await stranger.db.from("operators").select(column)).error?.message, column).toMatch(/permission denied/)
    }
    expect(ok(await stranger.db.rpc("my_operator"))).toEqual([])
    expect(ok(await stranger.db.rpc("pending_operators"))).toEqual([])
  })

  it("locks a verified name and rejects script or off-site addresses", async () => {
    const operator = await newOperator(admin)
    const rename = await operator.db.from("operators").update({ name: "A Famous Brand" }).eq("id", operator.operatorId)
    expect(rename.error?.message).toBe("name_locked")
    const logo = await operator.db.from("operators").update({ logo_url: "javascript:alert(1)" }).eq("id", operator.operatorId)
    expect(logo.error?.message).toMatch(/check constraint/)
    const image = await operator.db.from("trip_images").insert({ trip_id: await newTrip(operator), url: "//evil.example/x.gif" })
    expect(image.error?.message).toMatch(/check constraint/)
  })

  it("refuses wrong callers for every privileged action", async () => {
    const { tripId, operator } = await liveTrip(admin)
    const rival = await newOperator(admin)
    const nobody = "00000000-0000-0000-0000-000000000000"
    for (const [fn, args] of [
      ["set_operator_status", { p_operator: rival.operatorId, p_status: "verified" }],
      ["suspend_trip", { p_trip: tripId, p_reason: "x" }],
      ["set_trip_paused", { p_trip: tripId, p_paused: true }],
      ["review_revision", { p_trip: tripId, p_revision: nobody, p_approve: true }],
      ["submit_trip", { p_trip: tripId }],
      ["propose_revision", { p_trip: tripId, p_changes: { title: "Mine now" } }],
      ["set_review_hidden", { p_review: nobody, p_hidden: true }],
    ] as const) {
      expect((await rival.db.rpc(fn, args)).error?.message, fn).toBe("forbidden")
    }
    expect(ok(await operator.db.from("trips").select("status").eq("id", tripId).single())).toEqual({ status: "approved" })
  })
})

describe("privileges", () => {
  const callable = (role: string) =>
    sql(`select string_agg(p.proname, ',' order by p.proname) from pg_proc p
         where p.pronamespace = 'public'::regnamespace and p.prorettype <> 'trigger'::regtype
           and has_function_privilege('${role}', p.oid, 'execute')`).split(",")

  it("lets visitors call only the read helpers and search", () => {
    expect(callable("anon")).toEqual(["can_edit_trip", "can_see_booking", "can_see_trip", "has_booking_on",
      "is_admin", "my_operator_id", "owns_trip", "search_trips", "trip_is_public"])
  })

  it("never exposes internal or scheduled functions to signed-in users", () => {
    for (const name of ["check_rate_limit", "decline_open_requests", "log_action", "run_booking_jobs", "set_trip_note"]) {
      expect(callable("authenticated")).not.toContain(name)
    }
  })

  it("gives new functions no access by default", () => {
    expect(sql(`begin; create function public.probe() returns int language sql as 'select 1';
      select has_function_privilege('anon', 'public.probe()', 'execute'); rollback;`)).toContain("f")
  })

  it("gives visitors no write privilege on any table or column", () => {
    expect(sql(`select c.relname || ':' || p from pg_class c, unnest(array['INSERT','UPDATE','DELETE','TRUNCATE']) p
      where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','v')
        and (has_table_privilege('anon', c.oid, p)
             or (p in ('INSERT','UPDATE') and has_any_column_privilege('anon', c.oid, p)))`)).toBe("")
  })
})

describe("second review", () => {
  it("rejects photo paths that would break rendering", async () => {
    const operator = await newOperator(admin)
    const trip = await newTrip(operator)
    for (const url of ["/placeholder/lake.jpg?x=1", "/a.jpg#b", "//evil.example/a.jpg"]) {
      expect((await operator.db.from("trip_images").insert({ trip_id: trip, url })).error?.message, url).toMatch(/check constraint/)
    }
  })

  it("limits requests even when the database is called directly", async () => {
    const traveller = await newUser()
    const departures = []
    for (let i = 0; i < 11; i++) departures.push((await liveTrip(admin)).departureId)
    const results = []
    for (const departureId of departures) results.push(await traveller.db.rpc("create_booking", bookingArgs(departureId)))
    expect(results.filter((r) => !r.error)).toHaveLength(10)
    expect(results.at(-1)!.error?.message).toBe("rate_limited")
  }, 120_000)
})
