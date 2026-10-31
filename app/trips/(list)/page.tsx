import type { Metadata } from "next"
import Link from "next/link"
import { CompareCheck, CompareTray } from "@/components/client/compare"
import { SaveButton } from "@/components/client/save-button"
import { PageBand } from "@/components/site"
import { TripCard, TripGrid } from "@/components/trip"
import { Button, ButtonLink, EmptyState, Field } from "@/components/ui"
import { todayInIndia } from "@/lib/dates"
import { getPlaces, searchTrips } from "@/lib/services/catalog"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { CATEGORIES, searchSchema } from "@/lib/validation"
import { monthOptions, monthRange, toCard } from "@/lib/view/cards"
import { keepStaffOnDashboard } from "@/lib/view/guard"

export const metadata: Metadata = { title: "Find trips" }

type Params = Record<string, string | string[] | undefined>
const label = (value: string) => value[0]!.toUpperCase() + value.slice(1)

export default async function TripsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await keepStaffOnDashboard()
  const raw = Object.fromEntries(
    Object.entries(await searchParams).flatMap(([k, v]) => (typeof v === "string" && v ? [[k, v]] : [])),
  ) as Record<string, string>
  const db = await createClient()
  const [places, account] = await Promise.all([getPlaces(db), currentAccount()])

  // The header search box sends a place name; turn it into a destination.
  const typed = raw.q?.trim().toLowerCase()
  const matched = typed ? places.destinations.find((d) => d.name.toLowerCase().includes(typed)) : undefined
  const query = { ...raw, ...(matched ? { destination: matched.slug } : {}), ...monthRange(raw.month) }
  const parsed = searchSchema.safeParse(query)
  const filters = parsed.success ? parsed.data : searchSchema.parse({})
  const unknownPlace = Boolean(typed && !matched)
  const [result, wishlist] = await Promise.all([
    unknownPlace ? { trips: [], total: 0, page: 1, pageSize: 24 } : searchTrips(db, filters),
    account ? db.from("wishlists").select("trip_id") : null,
  ])
  const saved = new Set((wishlist?.data ?? []).map((w) => w.trip_id))

  const link = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(raw)
    next.delete("q")
    next.delete("page")
    if (matched) next.set("destination", matched.slug)
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) next.delete(key)
      else next.set(key, value)
    }
    return `/trips${next.size ? `?${next}` : ""}`
  }
  const place = places.destinations.find((d) => d.slug === filters.destination)?.name
  const pages = Math.ceil(result.total / result.pageSize)

  return (
    <>
      <PageBand title={place ? `Trips to ${place}` : "Find trips"} sub="Departures from independent operators" />
      <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48, display: "grid", gap: 24 }}>
        <form key={JSON.stringify(query)} action="/trips" method="get" className="ti-panel" aria-label="Filters"
          style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", alignItems: "end" }}>
          <Field label="Going to" as="select" name="destination" defaultValue={filters.destination ?? ""}>
            <option value="">Anywhere</option>
            {places.destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
          </Field>
          <Field label="Leaving from" as="select" name="city" defaultValue={filters.city ?? ""}>
            <option value="">Anywhere</option>
            {places.cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </Field>
          <Field label="When" as="select" name="month" defaultValue={raw.month ?? ""}>
            <option value="">Any month</option>
            {monthOptions(todayInIndia()).map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </Field>
          <Field label="Kind of trip" as="select" name="category" defaultValue={filters.category ?? ""}>
            <option value="">All kinds</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </Field>
          <Field label="Max price per person" name="maxPrice" type="number" min={1} defaultValue={filters.maxPrice ?? ""} />
          <Field label="Sort by" as="select" name="sort" defaultValue={filters.sort}>
            <option value="soonest">Soonest</option>
            <option value="price_low">Price: low to high</option>
            <option value="price_high">Price: high to low</option>
          </Field>
          <Button type="submit">Show trips</Button>
        </form>

        <p aria-live="polite">
          {result.total} {result.total === 1 ? "trip" : "trips"}
          {Object.keys(raw).length > 0 && <> · <Link href="/trips">Clear all</Link></>}
        </p>

        {result.trips.length ? (
          <TripGrid>
            {result.trips.map((row) => (
              <TripCard key={row.trip_id} trip={toCard(row)}
                saveButton={<SaveButton tripId={row.trip_id} initiallySaved={saved.has(row.trip_id)} signedIn={Boolean(account)} />}
                compare={<CompareCheck slug={row.slug} title={row.title} />} />
            ))}
          </TripGrid>
        ) : (
          <EmptyState title="No trips match" text={unknownPlace ? `We have no destination called "${raw.q}" yet.` : "Try another month, city or budget."}
            action={<ButtonLink href="/trips">Clear filters</ButtonLink>} />
        )}

        {pages > 1 && (
          <nav aria-label="Pages" style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            {result.page > 1 && <ButtonLink href={link({ page: String(result.page - 1) })} variant="secondary">Previous</ButtonLink>}
            <span>Page {result.page} of {pages}</span>
            {result.page < pages && <ButtonLink href={link({ page: String(result.page + 1) })} variant="secondary">Next</ButtonLink>}
          </nav>
        )}
      </div>
      <CompareTray />
    </>
  )
}
