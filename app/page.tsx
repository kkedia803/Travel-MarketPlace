import Image from "next/image"
import Link from "next/link"
import { Icon, type IconName } from "@/components/icon"
import { SectionHead } from "@/components/site"
import { TripCard, TripGrid } from "@/components/trip"
import { ButtonLink, EmptyState } from "@/components/ui"
import { todayInIndia } from "@/lib/dates"
import { searchTrips, getPlaces } from "@/lib/services/catalog"
import { createClient } from "@/lib/supabase/server"
import { searchSchema } from "@/lib/validation"
import { monthOptions, toCard } from "@/lib/view/cards"

const TILES = [
  ["Weekend trips", "weekend", "manali1"], ["Mountains", "mountains", "snow"], ["Treks", "treks", "hampta"],
  ["Desert", "desert", "desert"], ["Heritage", "heritage", "lake"], ["Beaches", "beaches", "bali1"],
  ["Backpacking", "backpacking", "hills"], ["International", "international", "udaipur2"],
] as const

function FinderField({ icon, label, name, children }: { icon: IconName; label: string; name: string; children: React.ReactNode }) {
  return (
    <div className="ti-fd">
      <Icon name={icon} size={19} />
      <span>
        <small><label htmlFor={`find-${name}`}>{label}</label></small>
        {children}
      </span>
    </div>
  )
}

export default async function Home() {
  const db = await createClient()
  const [places, soon, cheap] = await Promise.all([
    getPlaces(db),
    searchTrips(db, searchSchema.parse({})),
    searchTrips(db, searchSchema.parse({ maxPrice: 5000 })),
  ])
  const months = monthOptions(todayInIndia())

  return (
    <>
      <section className="ti-hero">
        {/* eslint-disable @next/next/no-img-element -- layered cut-outs positioned by the design system */}
        <img className="ti-hero-range" src="/placeholder/range.webp" alt="" />
        <img className="ti-hero-person" src="/placeholder/person.webp" alt="" />
        {/* eslint-enable @next/next/no-img-element */}
        <div className="ti-hero-scrim" />
        <div className="ti-wrap">
          <h1>Big mountains.<br /><span>Small budgets.</span></h1>
          <p>Group trips with fixed dates from independent operators.</p>
          <div className="ti-hero-dock">
            <form className="ti-finder" action="/trips" method="get">
              <div className="ti-finder-row">
                <FinderField icon="bus" label="Leaving from" name="city">
                  <select id="find-city" name="city" defaultValue="">
                    <option value="">Anywhere</option>
                    {places.cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </FinderField>
                <FinderField icon="pin" label="Going to" name="destination">
                  <select id="find-destination" name="destination" defaultValue="">
                    <option value="">Anywhere</option>
                    {places.destinations.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
                  </select>
                </FinderField>
                <FinderField icon="calendar" label="When" name="month">
                  <select id="find-month" name="month" defaultValue="">
                    <option value="">Any month</option>
                    {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </FinderField>
                <FinderField icon="ticket" label="Budget per person" name="maxPrice">
                  <select id="find-maxPrice" name="maxPrice" defaultValue="">
                    <option value="">Any budget</option>
                    {[5000, 8000, 15000, 30000].map((n) => <option key={n} value={n}>Up to ₹{n.toLocaleString("en-IN")}</option>)}
                  </select>
                </FinderField>
                <button type="submit" className="ti-btn ti-btn--primary ti-btn--lg"><Icon name="search" size={17} />Search trips</button>
              </div>
              <div className="ti-finder-mob">
                <span><b>Where to next?</b></span>
                <button type="submit" className="ti-btn ti-btn--primary"><Icon name="search" size={16} />Search trips</button>
              </div>
            </form>
            <div className="ti-hero-try">
              <Link href="/trips?destination=manali&maxPrice=5000">Manali under ₹5K</Link>
              <Link href="/trips?city=delhi&category=weekend">Weekend from Delhi</Link>
              <Link href="/trips?category=desert">Desert camps</Link>
              <Link href="/trips?category=treks&maxPrice=8000">Treks under ₹8K</Link>
            </div>
          </div>
        </div>
      </section>

      <nav className="ti-wrap ti-tiles" aria-label="Kinds of trip">
        {TILES.map(([label, category, photo]) => (
          <Link key={category} href={`/trips?category=${category}`}>
            <span><Image src={`/placeholder/${photo}.jpg`} alt="" width={200} height={130} style={{ objectFit: "cover", width: "100%", height: "100%" }} /></span>
            {label}
          </Link>
        ))}
      </nav>

      <div className="ti-wrap" style={{ display: "grid", gap: 48, paddingTop: 40, paddingBottom: 48 }}>
        <section>
          <SectionHead title="Leaving soon" sub="Earliest departures first"
            action={<ButtonLink href="/trips" variant="secondary" size="sm" iconRight="arrow">See all trips</ButtonLink>} />
          {soon.trips.length ? (
            <TripGrid>{soon.trips.slice(0, 8).map((row) => <TripCard key={row.trip_id} trip={toCard(row)} />)}</TripGrid>
          ) : (
            <EmptyState title="No trips listed yet" text="Operators are adding their departures. Check back soon."
              action={<ButtonLink href="/operator">List your trips</ButtonLink>} />
          )}
        </section>

        {cheap.trips.length > 0 && (
          <section>
            <SectionHead title="Under ₹5,000" sub="Per person, for the whole trip" />
            <TripGrid>{cheap.trips.slice(0, 4).map((row) => <TripCard key={row.trip_id} trip={toCard(row)} />)}</TripGrid>
          </section>
        )}

        <section id="booking">
          <SectionHead title="How booking works" sub="A request first, money only after the operator accepts" />
          <ol className="ti-grid ti-grid--4">
            {[
              ["Pick a date", "Choose a departure and see what the price covers."],
              ["Send a request", "Add traveller details. Nothing to pay on TracoIt."],
              ["Operator accepts", "Seats are confirmed only when the operator says yes."],
              ["Pay and go", "Pay the operator directly, then pack."],
            ].map(([title, text], i) => (
              <li key={title} className="ti-panel"><h3><em>{i + 1}</em>{title}</h3><p>{text}</p></li>
            ))}
          </ol>
        </section>

        <section className="ti-panel" style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2>Run group trips? Sell your seats here.</h2>
            <p>List a departure, set the seats and price, and answer requests in one place.</p>
          </div>
          <ButtonLink href="/operator" size="lg" iconRight="arrow">List your trips</ButtonLink>
        </section>
      </div>
    </>
  )
}
