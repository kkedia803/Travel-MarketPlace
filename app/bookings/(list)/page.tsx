import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { PageBand } from "@/components/site"
import { ButtonLink, EmptyState, Tag } from "@/components/ui"
import { formatPlainDate, isPlainDate } from "@/lib/dates"
import { formatRupees } from "@/lib/money"
import { myBookings } from "@/lib/services/traveller"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { STATUS } from "@/lib/view/status"
import { keepStaffOnDashboard } from "@/lib/view/guard"

export const metadata: Metadata = { title: "My trips", robots: { index: false } }

export default async function BookingsPage() {
  await keepStaffOnDashboard()
  const account = await currentAccount()
  if (!account) redirect("/sign-in?next=/bookings")
  const bookings = await myBookings(await createClient(), account.id)
  return (
    <>
      <PageBand title="My trips" />
      <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48, display: "grid", gap: 12 }}>
        {bookings.length === 0 && (
          <EmptyState title="No requests yet" text="When you request seats, they appear here." action={<ButtonLink href="/trips">Find trips</ButtonLink>} />
        )}
        {bookings.map((b) => (
          <article key={b.id} className="ti-panel" style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between" }}>
            <div>
              <Tag tone={STATUS[b.status].tone}>{STATUS[b.status].label}</Tag>
              <h2 style={{ fontSize: 20 }}>{b.trip?.title ?? "Trip no longer listed"}</h2>
              <p className="ti-muted">
                {b.departure && isPlainDate(b.departure.start_date) ? formatPlainDate(b.departure.start_date) : ""} · {b.seats}{" "}
                {b.seats === 1 ? "seat" : "seats"} · {b.request_no}
              </p>
            </div>
            <div style={{ display: "grid", gap: 8, justifyItems: "end" }}>
              <b>{formatRupees(b.total)}</b>
              <ButtonLink href={`/bookings/${b.id}`} variant="dark" size="sm">View</ButtonLink>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}
