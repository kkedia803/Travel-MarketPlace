import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { z } from "zod"
import { CancelBooking, ReviewForm } from "@/components/client/booking-actions"
import { Banner } from "@/components/ui"
import { formatPlainDate, isPlainDate, todayInIndia } from "@/lib/dates"
import { AppError } from "@/lib/errors"
import { formatRupees } from "@/lib/money"
import { myBooking } from "@/lib/services/traveller"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { STATUS } from "@/lib/view/status"
import { keepStaffOnDashboard } from "@/lib/view/guard"

export const metadata: Metadata = { title: "Your booking", robots: { index: false } }

const when = (value: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }).format(new Date(value))

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  await keepStaffOnDashboard()
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const account = await currentAccount()
  if (!account) redirect(`/sign-in?next=/bookings/${id}`)
  const booking = await myBooking(await createClient(), account.id, id).catch((error) => {
    if (error instanceof AppError && error.status === 404) notFound()
    throw error
  })
  const status = STATUS[booking.status]
  const date = booking.departure?.start_date
  const upcoming = Boolean(date && date > todayInIndia())
  const events = [...booking.events].sort((a, b) => a.created_at.localeCompare(b.created_at))

  return (
    <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48, display: "grid", gap: 20, maxWidth: 900 }}>
      <Banner tone={status.banner} title={status.title}>
        {status.text}{booking.decline_reason ? ` Reason: ${booking.decline_reason}` : ""}
        {events.find((e) => e.to_status === "cancelled")?.note ? ` Reason: ${events.find((e) => e.to_status === "cancelled")!.note}` : ""}
      </Banner>
      <section className="ti-panel">
        <p className="ti-muted">Request number <b>{booking.request_no}</b></p>
        <h1 style={{ fontSize: 28 }}>
          {booking.trip ? <Link href={`/trips/${booking.trip.slug}`}>{booking.trip.title}</Link> : "Trip no longer listed"}
        </h1>
        <dl className="ti-kv">
          <dt>Date</dt><dd>{date && isPlainDate(date) ? formatPlainDate(date) : "Not available"}</dd>
          <dt>From</dt><dd>{booking.departure?.city?.name}</dd>
          <dt>Pickup</dt><dd>{booking.departure?.pickup_point}</dd>
          <dt>Seats</dt><dd>{booking.seats}{booking.room_name ? ` (${booking.room_name})` : ""}</dd>
          <dt>Travellers</dt><dd>{booking.travellers.map((t) => t.full_name).join(", ")}</dd>
          <dt>Total</dt><dd><b>{formatRupees(booking.total)}</b></dd>
          <dt>Operator</dt><dd>{booking.trip?.operator?.name} {booking.status === "accepted" && booking.trip?.operator?.support_phone}</dd>
        </dl>
      </section>
      <section className="ti-panel" aria-label="History">
        <ol className="ti-tl">
          {events.map((event) => (
            <li key={event.created_at} className="done"><i /><b>{STATUS[event.to_status].label}</b><span>{when(event.created_at)}</span></li>
          ))}
        </ol>
      </section>
      {(booking.status === "requested" || booking.status === "accepted") && upcoming && <CancelBooking id={booking.id} />}
      {booking.status === "completed" && !booking.review && <ReviewForm id={booking.id} />}
    </div>
  )
}
