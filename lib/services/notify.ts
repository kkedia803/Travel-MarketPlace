import "server-only"
import { sendEmail } from "@/lib/email"
import { formatPlainDate, isPlainDate } from "@/lib/dates"
import { serverEnv } from "@/lib/env.server"
import { formatRupees } from "@/lib/money"
import { serviceClient } from "@/lib/supabase/service"

export type BookingEvent = "requested" | "accepted" | "declined" | "cancelled"

/** Tells both sides what happened. Never throws: the booking has already been saved. */
export async function notifyBooking(bookingId: string, event: BookingEvent) {
  try {
    const service = serviceClient()
    const { data } = await service
      .from("bookings")
      .select("request_no, total, seats, traveller_id, decline_reason, events:booking_events(to_status, note), departure:departures(start_date), trip:trips(title, operator:operators(support_email))")
      .eq("id", bookingId)
      .single()
    if (!data?.trip || !data.departure) return

    const date = isPlainDate(data.departure.start_date) ? formatPlainDate(data.departure.start_date) : data.departure.start_date
    const summary = `${data.trip.title}\n${date}\nSeats: ${data.seats}\nTotal: ${formatRupees(data.total)}\nRequest: ${data.request_no}`
    const site = serverEnv.siteUrl()
    const traveller = (await service.auth.admin.getUserById(data.traveller_id)).data.user?.email
    const operator = data.trip.operator?.support_email

    const cancelNote = data.events.find((e) => e.to_status === "cancelled")?.note
    const forTraveller = {
      requested: "Request sent. Your seats are not confirmed until the operator accepts.",
      accepted: "The operator accepted your request. Your seats are confirmed.",
      declined: `The operator declined your request. Reason: ${data.decline_reason ?? "not given"}`,
      cancelled: `This booking is cancelled.${cancelNote ? ` Reason: ${cancelNote}` : ""}`,
    }[event]
    if (traveller) {
      await sendEmail({ to: traveller, subject: `${data.request_no}: ${event}`, text: `${forTraveller}\n\n${summary}\n\n${site}/bookings/${bookingId}` })
    }
    if (operator && (event === "requested" || event === "cancelled")) {
      const lead = event === "requested" ? "New seat request. Reply within 48 hours." : "A booking was cancelled."
      await sendEmail({ to: operator, subject: `${data.request_no}: ${event}`, text: `${lead}\n\n${summary}\n\n${site}/operator` })
    }
  } catch (error) {
    console.error("Notification failed:", error instanceof Error ? error.message : error)
  }
}
