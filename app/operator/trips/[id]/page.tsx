import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { z } from "zod"
import { Action } from "@/components/client/action"
import { BasicsForm, Departures, InclusionsForm, PlanForm, RevisionForm } from "@/components/client/operator-forms"
import { INCLUSION_LABELS } from "@/components/trip"
import { Banner, Tag } from "@/components/ui"
import { AppError } from "@/lib/errors"
import { getPlaces } from "@/lib/services/catalog"
import { myOperator, myTrip } from "@/lib/services/operator"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { CATEGORIES, INCLUSIONS } from "@/lib/validation"
import { TRIP_STATUS } from "@/lib/view/trip-status"

export const metadata: Metadata = { title: "Manage trip", robots: { index: false } }

function fromRevision(value: unknown) {
  if (!value || typeof value !== "object") return {}
  const { cancellation_policy, ...rest } = value as Record<string, string>
  return { ...rest, ...(cancellation_policy ? { cancellationPolicy: cancellation_policy } : {}) }
}

export default async function ManageTripPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await currentAccount())?.role === "admin") redirect("/admin")
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  if (!(await currentAccount())) redirect(`/sign-in?next=/operator/trips/${id}`)
  const db = await createClient()
  const operator = await myOperator(db)
  if (!operator) redirect("/operator")
  const trip = await myTrip(db, operator.id, id).catch((error) => {
    if (error instanceof AppError && error.status === 404) notFound()
    throw error
  })
  const places = await getPlaces(db)
  const editable = trip.status === "draft" || trip.status === "rejected"
  const note = trip.private?.review_note
  const cityName = new Map(places.cities.map((c) => [c.id, c.name]))

  return (
    <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48, maxWidth: 860, display: "grid", gap: 16 }}>
      <p><Link href="/operator">← Dashboard</Link></p>
      <h1>{trip.title}</h1>
      <p><Tag tone={TRIP_STATUS[trip.status].tone}>{TRIP_STATUS[trip.status].label}</Tag></p>
      {note && <Banner tone="warn" compact title="Note from TracoIt">{note}</Banner>}
      {trip.private?.pending_revision && <Banner tone="info" compact title="A change is waiting for review">The current version stays live until then.</Banner>}
      {trip.status === "pending_review" && <Banner tone="warn" compact title="In review">You can still adjust dates and prices.</Banner>}

      {editable && (
        <BasicsForm tripId={trip.id} destinations={places.destinations} categories={CATEGORIES}
          initial={{
            destinationId: trip.destination_id, title: trip.title, description: trip.description, category: trip.category,
            effort: trip.effort, durationDays: trip.duration_days, durationNights: trip.duration_nights,
            groupSizeMax: trip.group_size_max, cancellationPolicy: trip.cancellation_policy,
          }} />
      )}
      {editable && (
        <PlanForm tripId={trip.id} days={trip.days.map((d) => ({ title: d.title, description: d.description ?? "" }))}
          images={trip.images.map((i) => ({ url: i.url, alt: i.alt }))} />
      )}
      <Departures tripId={trip.id} cities={places.cities}
        departures={trip.departures.map((d) => ({
          id: d.id, startDate: d.start_date, city: cityName.get(d.city_id) ?? "", price: d.price, discount: d.discount_percent,
          capacity: d.capacity, taken: d.seats_taken, status: d.status, pickup: d.pickup_point,
        }))} />
      {editable && (
        <InclusionsForm tripId={trip.id} kinds={INCLUSIONS.map((kind) => ({ kind, label: INCLUSION_LABELS[kind]! }))}
          inclusions={trip.inclusions.map((i) => ({ kind: i.kind, included: i.included, detail: i.detail ?? "" }))}
          rooms={trip.rooms.map((r) => ({ name: r.name, extraPrice: r.extra_price }))} />
      )}
      {editable && (
        <section className="ti-panel" style={{ display: "grid", gap: 8 }}>
          <h2>5. Submit for review</h2>
          <p>Needs a day-by-day plan, at least one photo, inclusions and a departure.</p>
          <Action label="Submit for review" variant="primary" path={`/operator/trips/${trip.id}/submit`} />
        </section>
      )}
      {(trip.status === "approved" || trip.status === "paused") && (
        <RevisionForm key={JSON.stringify(trip.private?.pending_revision)} tripId={trip.id} categories={CATEGORIES}
          live={{ title: trip.title, description: trip.description, category: trip.category, effort: trip.effort, cancellationPolicy: trip.cancellation_policy }}
          pending={fromRevision(trip.private?.pending_revision)} />
      )}
    </div>
  )
}
