import type { Metadata } from "next"
import Link from "next/link"
import { INCLUSION_LABELS } from "@/components/trip"
import { ButtonLink, EmptyState } from "@/components/ui"
import { PageBand } from "@/components/site"
import { formatPlainDate } from "@/lib/dates"
import { AppError } from "@/lib/errors"
import { discountedPrice, formatRupees } from "@/lib/money"
import { getTrip } from "@/lib/services/catalog"
import { createClient } from "@/lib/supabase/server"
import { todayInIndia, isPlainDate } from "@/lib/dates"
import { keepStaffOnDashboard } from "@/lib/view/guard"

export const metadata: Metadata = { title: "Compare trips", robots: { index: false } }

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ trips?: string }> }) {
  await keepStaffOnDashboard()
  const slugs = [...new Set(((await searchParams).trips ?? "").split(",").filter((s) => /^[a-z0-9-]{1,80}$/.test(s)))].slice(0, 3)
  const db = await createClient()
  const found = await Promise.all(slugs.map((slug) => getTrip(db, slug).catch((error) => {
    if (error instanceof AppError && error.status === 404) return null
    throw error
  })))
  const trips = found.filter((t) => t !== null)
  const today = todayInIndia()
  const next = (trip: (typeof trips)[number]) => trip.departures.find((d) => d.status === "open" && d.start_date > today && d.seats_taken < d.capacity)

  const rows: [string, (t: (typeof trips)[number]) => string][] = [
    ["Price per person", (t) => { const d = next(t); return d ? formatRupees(discountedPrice(d.price, d.discount_percent)) : "No open date" }],
    ["Next departure", (t) => { const d = next(t); return d && isPlainDate(d.start_date) ? `${formatPlainDate(d.start_date)} from ${d.city?.name}` : "None" }],
    ["Duration", (t) => `${t.duration_days} days, ${t.duration_nights} nights`],
    ["Effort", (t) => t.effort],
    ["Group size", (t) => (t.group_size_max ? `Up to ${t.group_size_max}` : "Not set")],
    ...["stay", "meals", "transport", "captain"].map((kind): [string, (t: (typeof trips)[number]) => string] => [
      INCLUSION_LABELS[kind]!,
      (t) => (t.inclusions.some((i) => i.kind === kind && i.included) ? "Included" : "Not included"),
    ]),
    ["If you cancel", (t) => t.cancellation_policy],
  ]

  return (
    <>
      <PageBand title="Compare trips" sub="The same facts for each" />
      <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48 }}>
        {trips.length < 2 ? (
          <EmptyState title="Pick at least two trips" text="Tick Compare on two or three trips in the search results."
            action={<ButtonLink href="/trips">Find trips</ButtonLink>} />
        ) : (
          <div className="ti-cmpwrap" style={{ overflowX: "auto" }} tabIndex={0} role="region" aria-label="Comparison table">
            <table className="ti-cmp">
              <thead>
                <tr>
                  <th scope="col"><span className="ti-sr">Fact</span></th>
                  {trips.map((t) => (
                    <th scope="col" key={t.id}><small>{t.operator?.name}</small><b><Link href={`/trips/${t.slug}`}>{t.title}</Link></b></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, value]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {trips.map((t) => <td key={t.id}>{value(t)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
