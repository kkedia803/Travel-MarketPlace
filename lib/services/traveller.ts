import "server-only"
import type { z } from "zod"
import type { Db } from "@/lib/api"
import { AppError, unwrap } from "@/lib/errors"
import { notifyBooking } from "@/lib/services/notify"
import type { bookingSchema, profileSchema, reviewSchema } from "@/lib/validation"

export async function getMe(db: Db, userId: string) {
  return unwrap(await db.from("profiles").select("id, full_name, phone, role").eq("id", userId).single())
}

export async function updateMe(db: Db, userId: string, input: z.infer<typeof profileSchema>) {
  if (input.fullName === undefined && input.phone === undefined) return getMe(db, userId)
  unwrap(await db.from("profiles").update({ full_name: input.fullName, phone: input.phone }).eq("id", userId).select("id"))
  return getMe(db, userId)
}

const BOOKING_FIELDS = `id, request_no, status, seats, total, unit_price, discount_percent, room_extra, room_name,
  contact_phone, decline_reason, expires_at, created_at,
  departure:departures(start_date, pickup_point, city:cities(name)),
  trip:trips(id, slug, title, operator:operators(name, slug, support_phone), images:trip_images(url, alt)),
  travellers:booking_travellers(full_name, age),
  events:booking_events(to_status, created_at, note),
  review:reviews(rating, body)`

export async function myBookings(db: Db, userId: string) {
  return unwrap(
    await db.from("bookings").select(BOOKING_FIELDS).eq("traveller_id", userId).order("created_at", { ascending: false }),
  )
}

export async function myBooking(db: Db, userId: string, id: string) {
  const booking = unwrap(await db.from("bookings").select(BOOKING_FIELDS).eq("traveller_id", userId).eq("id", id).maybeSingle())
  if (!booking) throw new AppError(404, "not_found", "Not found.")
  return booking
}

export async function requestSeats(db: Db, input: z.infer<typeof bookingSchema>) {
  const id = unwrap(
    await db.rpc("create_booking", {
      p_departure: input.departureId,
      p_seats: input.travellers.length,
      p_room: input.roomId ?? (null as unknown as string),
      p_phone: input.phone,
      p_key: input.requestKey,
      p_expected_total: input.expectedTotal,
      p_expected_date: input.expectedDate,
      p_travellers: input.travellers.map((t) => ({
        full_name: t.fullName, age: t.age, emergency_name: t.emergencyName,
        emergency_phone: t.emergencyPhone, consent: t.consent,
      })),
    }),
  )
  await notifyBooking(id, "requested")
  return { id }
}

export async function cancelBooking(db: Db, id: string, reason?: string) {
  unwrap(await db.rpc("cancel_booking", { p_booking: id, p_note: reason }))
  await notifyBooking(id, "cancelled")
  return { id, status: "cancelled" as const }
}

export async function reviewBooking(db: Db, id: string, input: z.infer<typeof reviewSchema>) {
  const reviewId = unwrap(await db.rpc("add_review", { p_booking: id, p_rating: input.rating, p_body: input.body }))
  return { id: reviewId }
}

export async function myWishlist(db: Db) {
  return unwrap(await db.from("wishlists").select("trip_id, trip:trips(slug, title, images:trip_images(url, alt))").order("created_at", { ascending: false }))
}

export async function addToWishlist(db: Db, tripId: string) {
  const { error } = await db.from("wishlists").insert({ trip_id: tripId })
  if (error && error.code !== "23505") unwrap({ data: null, error })
  return { tripId, saved: true }
}

export async function removeFromWishlist(db: Db, tripId: string) {
  unwrap(await db.from("wishlists").delete().eq("trip_id", tripId).select("trip_id"))
  return { tripId, saved: false }
}
