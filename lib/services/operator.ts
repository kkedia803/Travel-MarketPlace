import "server-only"
import { randomBytes } from "node:crypto"
import type { z } from "zod"
import type { Db } from "@/lib/api"
import { serverEnv } from "@/lib/env.server"
import { AppError, unwrap } from "@/lib/errors"
import { notifyBooking } from "@/lib/services/notify"
import { signParameters, uploadParameters } from "@/lib/uploads"
import {
  TERMS_VERSION, isAllowedImageUrl, slugify,
  type departureCreateSchema, type departureUpdateSchema, type operatorSchema, type operatorUpdateSchema, type revisionSchema,
  type tripCreateSchema, type tripUpdateSchema, type uploadSchema,
} from "@/lib/validation"

const suffix = () => randomBytes(3).toString("hex")

export async function myOperator(db: Db) {
  const rows = unwrap(await db.rpc("my_operator"))
  return rows[0] ?? null
}

export async function requireOperator(db: Db) {
  const operator = await myOperator(db)
  if (!operator) throw new AppError(403, "forbidden", "Apply as an operator first.")
  return operator
}

export async function applyAsOperator(db: Db, input: z.infer<typeof operatorSchema>) {
  const id = unwrap(
    await db.rpc("apply_operator", {
      p_name: input.name, p_slug: `${slugify(input.name) || "operator"}-${suffix()}`, p_about: input.about,
      p_phone: input.phone, p_email: input.email, p_terms_version: TERMS_VERSION,
    }),
  )
  return { id }
}

export async function updateOperator(db: Db, input: z.infer<typeof operatorUpdateSchema>) {
  const operator = await requireOperator(db)
  if (input.logoUrl) checkImages([{ url: input.logoUrl }])
  const fields = Object.fromEntries(
    Object.entries({ about: input.about, support_phone: input.phone, support_email: input.email, logo_url: input.logoUrl })
      .filter(([, value]) => value !== undefined),
  )
  // No RETURNING: the private columns of the row are not selectable by the API role.
  if (Object.keys(fields).length) unwrap(await db.from("operators").update(fields as never).eq("id", operator.id))
  return { id: operator.id }
}

export async function myTrips(db: Db, operatorId: string) {
  return unwrap(
    await db.from("trips")
      .select("id, slug, title, status, updated_at, private:trip_private(review_note, pending_revision), images:trip_images(url, alt), departures(id, start_date, price, capacity, seats_taken, status)")
      .eq("operator_id", operatorId)
      .order("updated_at", { ascending: false }),
  )
}

export async function myTrip(db: Db, operatorId: string, id: string) {
  const trip = unwrap(
    await db.from("trips")
      .select(`*, private:trip_private(review_note, pending_revision), days:trip_days(day_number, title, description),
        images:trip_images(url, alt, position), inclusions:trip_inclusions(kind, included, detail),
        rooms:room_options(id, name, extra_price),
        departures(id, city_id, start_date, price, discount_percent, capacity, seats_taken, pickup_point, status)`)
      .eq("operator_id", operatorId).eq("id", id)
      .order("day_number", { referencedTable: "trip_days" })
      .order("position", { referencedTable: "trip_images" })
      .order("start_date", { referencedTable: "departures" })
      .maybeSingle(),
  )
  if (!trip) throw new AppError(404, "not_found", "Not found.")
  return trip
}

function checkImages(images: { url: string }[] | undefined) {
  const cloud = serverEnv.cloudinary()?.cloud
  if (images?.some((image) => !isAllowedImageUrl(image.url, cloud))) {
    throw new AppError(422, "invalid", "Upload photos through the site.", { images: "Photo address is not allowed" })
  }
}

type TripFields = z.infer<typeof tripUpdateSchema>
const columns = (t: TripFields) => ({
  destination_id: t.destinationId, title: t.title, description: t.description, category: t.category,
  effort: t.effort, duration_days: t.durationDays, duration_nights: t.durationNights,
  group_size_max: t.groupSizeMax, cancellation_policy: t.cancellationPolicy,
})
const contentOf = ({ days, images, inclusions, rooms }: TripFields) =>
  Object.fromEntries(Object.entries({ days, images, inclusions, rooms }).filter(([, value]) => value !== undefined))

export async function createTrip(db: Db, operatorId: string, input: z.infer<typeof tripCreateSchema>) {
  checkImages(input.images)
  const trip = unwrap(
    await db.from("trips")
      .insert({ ...columns(input), operator_id: operatorId, slug: `${slugify(input.title) || "trip"}-${suffix()}` } as never)
      .select("id, slug")
      .single(),
  ) as { id: string; slug: string }
  const content = contentOf(input)
  if (Object.keys(content).length) unwrap(await db.rpc("save_trip_content", { p_trip: trip.id, p_content: content }))
  return trip
}

export async function updateTrip(db: Db, operatorId: string, id: string, input: TripFields) {
  checkImages(input.images)
  const current = await myTrip(db, operatorId, id)
  if (current.status !== "draft" && current.status !== "rejected") {
    throw new AppError(409, "not_allowed", "This trip is live or in review. Send a change request instead.")
  }
  const fields = Object.fromEntries(Object.entries(columns(input)).filter(([, value]) => value !== undefined))
  if (Object.keys(fields).length) unwrap(await db.from("trips").update(fields as never).eq("id", id).select("id"))
  const content = contentOf(input)
  if (Object.keys(content).length) unwrap(await db.rpc("save_trip_content", { p_trip: id, p_content: content }))
  return { id }
}

export async function deleteTrip(db: Db, id: string) {
  const rows = unwrap(await db.from("trips").delete().eq("id", id).select("id"))
  if (!rows.length) throw new AppError(409, "not_allowed", "Only your own drafts can be deleted.")
  return { id }
}

export async function submitTrip(db: Db, id: string) {
  unwrap(await db.rpc("submit_trip", { p_trip: id }))
  return { id, status: "pending_review" as const }
}

export async function pauseTrip(db: Db, id: string, paused: boolean) {
  unwrap(await db.rpc("set_trip_paused", { p_trip: id, p_paused: paused }))
  return { id, status: paused ? ("paused" as const) : ("approved" as const) }
}

export async function proposeRevision(db: Db, id: string, input: z.infer<typeof revisionSchema>) {
  const { cancellationPolicy, ...rest } = input
  const changes = { ...rest, ...(cancellationPolicy ? { cancellation_policy: cancellationPolicy } : {}) }
  unwrap(await db.rpc("propose_revision", { p_trip: id, p_changes: changes }))
  return { id }
}

export async function addDeparture(db: Db, tripId: string, input: z.infer<typeof departureCreateSchema>) {
  return unwrap(
    await db.from("departures").insert({
      trip_id: tripId, city_id: input.cityId, start_date: input.startDate, price: input.price,
      discount_percent: input.discountPercent, capacity: input.capacity, pickup_point: input.pickupPoint,
    }).select("id").single(),
  )
}

export async function updateDeparture(db: Db, id: string, input: z.infer<typeof departureUpdateSchema>) {
  const fields = Object.fromEntries(
    Object.entries({
      start_date: input.startDate, price: input.price, discount_percent: input.discountPercent,
      capacity: input.capacity, pickup_point: input.pickupPoint, status: input.status,
    }).filter(([, value]) => value !== undefined),
  )
  if (!Object.keys(fields).length) return { id }
  const rows = unwrap(await db.from("departures").update(fields as never).eq("id", id).select("id"))
  if (!rows.length) throw new AppError(404, "not_found", "Not found.")
  return { id }
}

export async function operatorBookings(db: Db, operatorId: string) {
  return unwrap(
    await db.from("bookings")
      .select(`id, request_no, status, seats, total, room_name, contact_phone, expires_at, created_at,
        departure:departures(start_date, pickup_point, city:cities(name)),
        trip:trips!inner(id, title, operator_id),
        travellers:booking_travellers(full_name, age, emergency_name, emergency_phone)`)
      .eq("trip.operator_id", operatorId)
      .order("created_at", { ascending: false }),
  )
}

export async function respondToBooking(db: Db, id: string, accept: boolean, reason?: string) {
  const status = unwrap(await db.rpc("respond_booking", { p_booking: id, p_accept: accept, p_reason: reason }))
  await notifyBooking(id, accept ? "accepted" : "declined")
  return { id, status }
}

export async function signUpload(db: Db, input: z.infer<typeof uploadSchema>) {
  const operator = await requireOperator(db)
  const config = serverEnv.cloudinary()
  if (!config) throw new AppError(503, "uploads_off", "Uploads are not set up yet.")
  const parameters = uploadParameters(input.purpose, operator.id)
  return {
    url: `https://api.cloudinary.com/v1_1/${config.cloud}/image/upload`,
    fields: { ...parameters, api_key: config.key, signature: signParameters(parameters, config.secret) },
  }
}
