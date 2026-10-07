import "server-only"
import type { z } from "zod"
import type { Db } from "@/lib/api"
import { AppError, unwrap } from "@/lib/errors"
import type { operatorStatusSchema, revisionReviewSchema, tripReviewSchema } from "@/lib/validation"

export async function requireAdmin(db: Db) {
  if (!unwrap(await db.rpc("is_admin"))) throw new AppError(403, "forbidden", "You do not have access to this.")
}

export async function reviewQueue(db: Db) {
  const trip = `id, slug, title, description, category, effort, duration_days, cancellation_policy, status, updated_at,
    operator:operators(id, name, status), destination:destinations(name), days:trip_days(day_number, title, description),
    images:trip_images(url, alt), inclusions:trip_inclusions(kind, included, detail),
    departures(start_date, price, discount_percent, capacity, pickup_point), private:trip_private(review_note, pending_revision)`
  const [operators, trips, revisions, messages] = await Promise.all([
    db.rpc("pending_operators"),
    db.from("trips").select(trip).eq("status", "pending_review").order("updated_at"),
    db.from("trip_private").select("trip_id, revision_id, pending_revision, trip:trips(title, description, category, effort, cancellation_policy)").not("pending_revision", "is", null),
    db.from("contact_messages").select("id, name, email, subject, message, created_at").order("created_at", { ascending: false }).limit(50),
  ])
  return { operators: unwrap(operators), trips: unwrap(trips), revisions: unwrap(revisions), messages: unwrap(messages) }
}

export async function setOperatorStatus(db: Db, id: string, input: z.infer<typeof operatorStatusSchema>) {
  if (input.status !== "verified" && !input.reason) throw new AppError(422, "reason_required", "Please give a reason.")
  unwrap(await db.rpc("set_operator_status", { p_operator: id, p_status: input.status, p_reason: input.reason }))
  return { id, status: input.status }
}

export async function reviewTrip(db: Db, id: string, input: z.infer<typeof tripReviewSchema>) {
  unwrap(await db.rpc("review_trip", { p_trip: id, p_approve: input.approve, p_note: input.note }))
  return { id, status: input.approve ? "approved" : "rejected" }
}

export async function reviewRevision(db: Db, id: string, input: z.infer<typeof revisionReviewSchema>) {
  unwrap(await db.rpc("review_revision", { p_trip: id, p_revision: input.revisionId, p_approve: input.approve, p_note: input.note }))
  return { id }
}

export async function unsuspendTrip(db: Db, id: string) {
  unwrap(await db.rpc("unsuspend_trip", { p_trip: id }))
  return { id, status: "paused" as const }
}

export async function setReviewHidden(db: Db, id: string, hidden: boolean) {
  unwrap(await db.rpc("set_review_hidden", { p_review: id, p_hidden: hidden }))
  return { id, hidden }
}

export async function suspendTrip(db: Db, id: string, reason: string) {
  unwrap(await db.rpc("suspend_trip", { p_trip: id, p_reason: reason }))
  return { id, status: "suspended" as const }
}
