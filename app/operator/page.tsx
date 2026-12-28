import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Action } from "@/components/client/action"
import { ApplyForm, OperatorProfile } from "@/components/client/operator-forms"
import { PageBand } from "@/components/site"
import { Banner, ButtonLink, EmptyState, Tag } from "@/components/ui"
import { formatPlainDate, isPlainDate, todayInIndia } from "@/lib/dates"
import { formatRupees } from "@/lib/money"
import { myOperator, myTrips, operatorBookings } from "@/lib/services/operator"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { STATUS } from "@/lib/view/status"
import { TRIP_STATUS } from "@/lib/view/trip-status"

export const metadata: Metadata = { title: "Operator dashboard", robots: { index: false } }

const date = (value: string | undefined) => (value && isPlainDate(value) ? formatPlainDate(value) : "")
const wrap = { paddingTop: 24, paddingBottom: 48, display: "grid", gap: 24 } as const

export default async function OperatorPage() {
  if ((await currentAccount())?.role === "admin") redirect("/admin")
  if (!(await currentAccount())) redirect("/sign-in?next=/operator")
  const db = await createClient()
  const operator = await myOperator(db)

  if (!operator) {
    return (
      <>
        <PageBand title="List your trips" sub="Reach travellers looking for group and backpacking trips" />
        <div className="ti-wrap" style={{ ...wrap, maxWidth: 640 }}><ApplyForm /></div>
      </>
    )
  }

  const [trips, bookings] = await Promise.all([myTrips(db, operator.id), operatorBookings(db, operator.id)])
  const open = bookings.filter((b) => b.status === "requested")
  const accepted = bookings.filter((b) => b.status === "accepted")
  const today = todayInIndia()
  const departures = trips
    .flatMap((t) => t.departures.map((d) => ({ ...d, title: t.title, tripId: t.id })))
    .filter((d) => d.start_date > today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))

  return (
    <>
      <PageBand title={operator.name} sub="Requests, departures and trips" />
      <div className="ti-wrap" style={wrap}>
        {operator.status !== "verified" && (
          <Banner tone={operator.status === "pending" ? "warn" : "danger"} compact
            title={operator.status === "pending" ? "Waiting for verification" : `Your account is ${operator.status}`}>
            {operator.status === "pending" ? "You can prepare trips now. They go live after we verify you." : operator.status_reason}
          </Banner>
        )}

        <section aria-labelledby="requests">
          <h2 id="requests">Requests ({open.length})</h2>
          {open.length === 0 ? <p className="ti-muted">No requests waiting.</p> : (
            <ul style={{ display: "grid", gap: 12 }}>
              {open.map((b) => (
                <li key={b.id} className="ti-panel" style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "space-between" }}>
                  <div>
                    <b>{b.trip.title}</b>
                    <p>{date(b.departure?.start_date)} from {b.departure?.city?.name} · {b.seats} {b.seats === 1 ? "seat" : "seats"} · {formatRupees(b.total)}{b.room_name ? ` · ${b.room_name}` : ""}</p>
                    <ul>
                      {b.travellers.map((t) => (
                        <li key={t.full_name}>{t.full_name}, {t.age}. Emergency: {t.emergency_name} {t.emergency_phone}</li>
                      ))}
                    </ul>
                  </div>
                  <div style={{ display: "grid", gap: 6, alignContent: "start" }}>
                    <Action label="Accept" variant="primary" path={`/operator/bookings/${b.id}/accept`} />
                    <Action label="Decline" path={`/operator/bookings/${b.id}/decline`} reason="reason" />
                    <a className="ti-btn ti-btn--secondary ti-btn--sm" href={`https://wa.me/${b.contact_phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}`} target="_blank" rel="noreferrer">WhatsApp {b.contact_phone}</a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {accepted.length > 0 && (
          <section aria-labelledby="confirmed">
            <h2 id="confirmed">Confirmed travellers</h2>
            <ul style={{ display: "grid", gap: 8 }}>
              {accepted.map((b) => (
                <li key={b.id} className="ti-panel">
                  <Tag tone={STATUS.accepted.tone}>{b.request_no}</Tag> <b>{b.trip.title}</b>, {date(b.departure?.start_date)}: {b.travellers.map((t) => t.full_name).join(", ")} · {b.contact_phone}
                  <Action label="Cancel booking" path={`/bookings/${b.id}/cancel`} reason="reason" variant="ghost" />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="departures">
          <h2 id="departures">Upcoming departures</h2>
          {departures.length === 0 ? <p className="ti-muted">No upcoming dates.</p> : (
            <div className="ti-tablewrap" style={{ overflowX: "auto" }} tabIndex={0} role="region" aria-label="Departures">
              <table className="ti-table">
                <thead><tr><th scope="col">Date</th><th scope="col">Trip</th><th scope="col">Seats filled</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {departures.map((d) => (
                    <tr key={d.id}>
                      <td><b>{date(d.start_date)}</b></td>
                      <td>{d.title}</td>
                      <td>{d.seats_taken} of {d.capacity}</td>
                      <td><Tag tone={d.status === "open" ? "leaf" : "neutral"}>{d.status}</Tag></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="trips">
          <h2 id="trips">My trips</h2>
          <p><ButtonLink href="/operator/trips/new" icon="plus">Add a trip</ButtonLink></p>
          {trips.length === 0 ? <EmptyState title="No trips yet" text="Add your first trip. You can save it as a draft." /> : (
            <ul style={{ display: "grid", gap: 8, marginTop: 12 }}>
              {trips.map((t) => (
                <li key={t.id} className="ti-panel" style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center" }}>
                  <div><Tag tone={TRIP_STATUS[t.status].tone}>{TRIP_STATUS[t.status].label}</Tag> <b>{t.title}</b></div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <ButtonLink href={`/operator/trips/${t.id}`} variant="dark" size="sm">Manage</ButtonLink>
                    {t.status === "approved" && <Action label="Pause" path={`/operator/trips/${t.id}/pause`} body={{ paused: true }} />}
                    {t.status === "paused" && <Action label="Resume" path={`/operator/trips/${t.id}/pause`} body={{ paused: false }} />}
                    {t.status === "draft" && <Action label="Delete" method="DELETE" path={`/operator/trips/${t.id}`} confirm="Delete this draft?" variant="ghost" />}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div style={{ maxWidth: 640 }}>
          <OperatorProfile about={operator.about ?? ""} phone={operator.support_phone} email={operator.support_email} />
        </div>
      </div>
    </>
  )
}
