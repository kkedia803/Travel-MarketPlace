import Image from "next/image"
import Link from "next/link"
import { Icon, type IconName } from "@/components/icon"
import { SectionHead } from "@/components/site"
import { TripCard, TripGrid } from "@/components/trip"
import { ButtonLink, Chip } from "@/components/ui"
import { todayInIndia } from "@/lib/dates"
import { formatRupees } from "@/lib/money"
import { getPlaces, searchTrips } from "@/lib/services/catalog"
import { createClient } from "@/lib/supabase/server"
import { searchSchema } from "@/lib/validation"
import { monthOptions, toCard } from "@/lib/view/cards"
import { keepStaffOnDashboard } from "@/lib/view/guard"

const TILES = [
  ["Weekend trips", "weekend", "manali1"], ["Mountains", "mountains", "snow"], ["Treks", "treks", "hampta"],
  ["Desert", "desert", "desert"], ["Heritage", "heritage", "lake"], ["Beaches", "beaches", "bali1"],
  ["Backpacking", "backpacking", "hills"], ["International", "international", "udaipur2"],
] as const

const TABS = [["", "All trips"], ["weekend", "Weekend trips"], ["treks", "Treks"], ["backpacking", "Backpacking"], ["international", "International"]] as const

const DESTINATIONS = [
  ["manali", "Manali", "manali3"], ["jaisalmer", "Jaisalmer", "desert"], ["kasol", "Kasol", "hills"], ["udaipur", "Udaipur", "udaipur1"],
  ["rishikesh", "Rishikesh", "river"], ["ladakh", "Ladakh", "hampta"], ["goa", "Goa", "bali1"], ["mcleodganj", "McLeod Ganj", "ridge"],
  ["spiti", "Spiti Valley", "snow"], ["munnar", "Munnar", "lake"],
] as const

const WHY: [IconName, string, string][] = [
  ["check", "Checked before listing", "We verify each operator and review every trip before it appears."],
  ["grid", "Compare like for like", "Stay, meals, transport and refund rules, shown the same way for every trip."],
  ["ticket", "Nothing to pay upfront", "Request your seats. Pay the operator only after they accept."],
  ["info", "Honest reviews only", "Only travellers who completed a trip can review it."],
]

const FAQ = [
  ["Is my seat confirmed when I send a request?", "Not yet. The operator has 48 hours to accept or decline. Your seats are confirmed only when they accept."],
  ["Do I pay on TracoIt?", "No. You pay the operator directly after they accept. TracoIt does not take payments today."],
  ["Who runs the trips?", "Independent travel operators. Each trip page names the operator and lets you message them on WhatsApp."],
  ["Can I cancel?", "Yes, from My trips until the departure date. Refunds follow the rules shown on the trip page."],
  ["Can I go alone?", "Yes. These are group trips, so you can request a single seat and travel with the group."],
]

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
  await keepStaffOnDashboard()
  const db = await createClient()
  const [places, soon, byDestination] = await Promise.all([
    getPlaces(db),
    searchTrips(db, searchSchema.parse({})),
    Promise.all(DESTINATIONS.map(([slug]) => searchTrips(db, searchSchema.parse({ destination: slug, sort: "price_low" })))),
  ])
  const months = monthOptions(todayInIndia())
  const deals = soon.trips.filter((t) => t.discount_percent > 0).slice(0, 4)
  // Destinations with trips come first; the rest stay browsable without a price.
  const destinations = DESTINATIONS.map(([slug, name, photo], i) => ({
    slug, name, photo, count: byDestination[i]!.total, from: byDestination[i]!.trips[0]?.final_price,
  })).sort((a, b) => Number(b.count > 0) - Number(a.count > 0)).slice(0, 8)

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
              <fieldset className="ti-finder-tabs">
                <legend className="ti-sr">Kind of trip</legend>
                {TABS.map(([value, label]) => (
                  <label key={label}><input type="radio" name="category" value={value} defaultChecked={value === ""} />{label}</label>
                ))}
              </fieldset>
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
                    {[5000, 8000, 15000, 30000].map((n) => <option key={n} value={n}>Up to {formatRupees(n)}</option>)}
                  </select>
                </FinderField>
                <button type="submit" className="ti-btn ti-btn--primary ti-btn--lg"><Icon name="search" size={17} />Search trips</button>
              </div>
              <div className="ti-finder-mob">
                <span><b>Where to next?</b></span>
                <button type="submit" className="ti-btn ti-btn--primary"><Icon name="search" size={16} />Search trips</button>
              </div>
            </form>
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

      <div className="ti-wrap ti-home">
        {soon.trips.length > 0 && (
          <section>
            <SectionHead title="Leaving soon" sub="Earliest departures first"
              action={<ButtonLink href="/trips" variant="secondary" size="sm" iconRight="arrow">See all trips</ButtonLink>} />
            <TripGrid>{soon.trips.slice(0, 8).map((row) => <TripCard key={row.trip_id} trip={toCard(row)} />)}</TripGrid>
          </section>
        )}

        <section>
          <SectionHead title="Popular destinations" sub="Pick a place and see every departure"
            action={<ButtonLink href="/trips" variant="secondary" size="sm" iconRight="arrow">All trips</ButtonLink>} />
          <div className="ti-dest">
            {destinations.map((d) => (
              <Link key={d.slug} href={`/trips?destination=${d.slug}`}>
                <Image src={`/placeholder/${d.photo}.jpg`} alt="" fill sizes="(max-width: 720px) 50vw, 33vw" style={{ objectFit: "cover" }} />
                <span>
                  <b>{d.name}</b>
                  <small>{d.count ? `${d.count} ${d.count === 1 ? "trip" : "trips"} from ${formatRupees(d.from!)}` : "Explore trips"}</small>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {deals.length > 0 && (
          <section>
            <SectionHead title="Discounts from operators" sub="Set by the operator, shown against their own price" />
            <TripGrid>{deals.map((row) => <TripCard key={row.trip_id} trip={toCard(row)} />)}</TripGrid>
          </section>
        )}

        <section>
          <SectionHead title="Start with your budget" sub="Per person, for the whole trip" />
          <div className="ti-budget">
            {[
              ["Under ₹5,000", "Weekend escapes", "/trips?maxPrice=5000"],
              ["Under ₹10,000", "Long weekends", "/trips?maxPrice=10000"],
              ["Under ₹25,000", "A week in the hills", "/trips?maxPrice=25000"],
              ["Any budget", "Big trips, abroad too", "/trips?sort=price_high"],
            ].map(([title, text, href]) => (
              <Link key={title} href={href!}><b>{title}</b><span>{text}</span></Link>
            ))}
          </div>
        </section>

        <section>
          <SectionHead title="When are you free?" sub="See what leaves that month" />
          <div className="ti-chips">
            {months.slice(0, 6).map((m) => <Chip key={m.value} href={`/trips?month=${m.value}`} icon="calendar">{m.label}</Chip>)}
          </div>
        </section>

        <section>
          <SectionHead title="Travel your way" />
          <div className="ti-mood">
            {[
              ["Weekend getaways", "Leave Friday, back by Monday", "weekend", "manali1"],
              ["Backpacking", "Hostels, trails and new people", "backpacking", "ridge"],
              ["Pilgrimage", "Temple towns and yatras", "pilgrimage", "udaipur2"],
            ].map(([title, text, category, photo]) => (
              <Link key={category} href={`/trips?category=${category}`}>
                <Image src={`/placeholder/${photo}.jpg`} alt="" fill sizes="(max-width: 720px) 100vw, 33vw" style={{ objectFit: "cover" }} />
                <span><b>{title}</b>{text}</span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <SectionHead title="Leaving from your city" />
          <div className="ti-chips">
            {places.cities.map((c) => <Chip key={c.slug} href={`/trips?city=${c.slug}`} icon="bus">{c.name}</Chip>)}
          </div>
        </section>

        <section aria-label="Why TracoIt" className="ti-why">
          {WHY.map(([icon, title, text]) => (
            <div key={title}><span><Icon name={icon} size={20} /></span><h3>{title}</h3><p>{text}</p></div>
          ))}
        </section>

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

        <section className="ti-faq">
          <SectionHead title="Questions people ask" />
          {FAQ.map(([question, answer]) => (
            <details key={question}><summary>{question}</summary><p>{answer}</p></details>
          ))}
        </section>

        <section className="ti-cta">
          <div>
            <h2>Run group trips? Sell your seats here.</h2>
            <p>List a departure, set the seats and price, and answer requests in one place.</p>
          </div>
          <ButtonLink href="/operator" variant="sun" size="lg" iconRight="arrow">List your trips</ButtonLink>
        </section>

        <nav className="ti-links" aria-label="Popular searches">
          {[
            ["Destinations", destinations.slice(0, 6).map((d) => [`${d.name} group trips`, `/trips?destination=${d.slug}`])],
            ["From your city", places.cities.slice(0, 6).map((c) => [`Trips from ${c.name}`, `/trips?city=${c.slug}`])],
            ["By budget", [["Trips under ₹5,000", "/trips?maxPrice=5000"], ["Trips under ₹8,000", "/trips?maxPrice=8000"], ["Trips under ₹15,000", "/trips?maxPrice=15000"]]],
            ["By kind", TILES.slice(0, 6).map(([label, category]) => [label, `/trips?category=${category}`])],
          ].map(([title, links]) => (
            <div key={title as string}>
              <h3>{title as string}</h3>
              {(links as string[][]).map(([label, href]) => <Link key={label} href={href!}>{label}</Link>)}
            </div>
          ))}
        </nav>
      </div>
    </>
  )
}
