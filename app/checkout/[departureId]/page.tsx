import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { z } from "zod"
import { CheckoutForm } from "@/components/client/checkout-form"
import { ButtonLink, EmptyState } from "@/components/ui"
import { formatPlainDate, isPlainDate, todayInIndia } from "@/lib/dates"
import { discountedPrice, formatRupees } from "@/lib/money"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { keepStaffOnDashboard } from "@/lib/view/guard"

export const metadata: Metadata = { title: "Review and request", robots: { index: false } }

type Props = { params: Promise<{ departureId: string }>; searchParams: Promise<{ seats?: string; room?: string }> }

export default async function CheckoutPage({ params, searchParams }: Props) {
  await keepStaffOnDashboard()
  const { departureId } = await params
  const query = await searchParams
  if (!z.uuid().safeParse(departureId).success) notFound()
  const account = await currentAccount()
  if (!account) {
    const back = `/checkout/${departureId}?seats=${query.seats ?? 1}${query.room ? `&room=${query.room}` : ""}`
    redirect(`/sign-in?next=${encodeURIComponent(back)}`)
  }

  const db = await createClient()
  const { data: departure } = await db
    .from("departures")
    .select("id, start_date, price, discount_percent, capacity, seats_taken, status, pickup_point, city:cities(name), trip:trips(id, slug, title, status, operator:operators(name))")
    .eq("id", departureId)
    .maybeSingle()
  if (!departure?.trip) notFound()

  const left = departure.capacity - departure.seats_taken
  const open = departure.status === "open" && departure.trip.status === "approved" && left > 0 && departure.start_date > todayInIndia()
  if (!open || !isPlainDate(departure.start_date)) {
    return (
      <div className="ti-wrap" style={{ paddingBlock: 48 }}>
        <EmptyState title="This departure is not open" text="It may be full, closed or already gone."
          action={<ButtonLink href={`/trips/${departure.trip.slug}`}>See other dates</ButtonLink>} />
      </div>
    )
  }

  const seats = Math.max(1, Math.min(Number.parseInt(query.seats ?? "1", 10) || 1, left, 20))
  const room = z.uuid().safeParse(query.room).success
    ? (await db.from("room_options").select("id, name, extra_price").eq("id", query.room!).eq("trip_id", departure.trip.id).maybeSingle()).data
    : null
  const each = discountedPrice(departure.price, departure.discount_percent) + (room?.extra_price ?? 0)
  const total = each * seats

  return (
    <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48 }}>
      <h1>Review and request</h1>
      <div style={{ display: "grid", gap: 24, marginTop: 16, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", alignItems: "start" }}>
        <CheckoutForm departureId={departure.id} roomId={room?.id ?? null} seats={seats} total={total} date={departure.start_date}
          name={account.fullName ?? ""} phone={account.phone ?? ""} />
        <aside className="ti-psum" aria-label="Price details">
          <div className="ti-psum-s">
            <h2>{departure.trip.title}</h2>
            <p className="ti-muted">{departure.trip.operator?.name}</p>
            <p>{formatPlainDate(departure.start_date)} from {departure.city?.name}. Pickup: {departure.pickup_point}</p>
            <p className="ti-line"><span>{formatRupees(each)} × {seats}{room ? ` (${room.name})` : ""}</span><span>{formatRupees(total)}</span></p>
            <p className="ti-line ti-line--total"><span>Total</span><span>{formatRupees(total)}</span></p>
          </div>
          <p className="ti-paynow"><span>Pay now</span><span>₹0</span></p>
        </aside>
      </div>
    </div>
  )
}
