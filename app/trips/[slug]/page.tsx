import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { BuyBox } from "@/components/client/buy-box"
import { SaveButton } from "@/components/client/save-button"
import { InclusionList, Itinerary } from "@/components/trip"
import { Banner, Tag } from "@/components/ui"
import { discountedPrice } from "@/lib/money"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { loadTrip } from "@/lib/view/trip"

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { trip, departures } = await loadTrip((await params).slug)
  const lowest = departures.length ? Math.min(...departures.map((d) => discountedPrice(d.price, d.discount))) : null
  const description = `${trip.duration_days} days in ${trip.destination?.name} with ${trip.operator?.name}${lowest ? `, from ₹${lowest.toLocaleString("en-IN")} per person` : ""}.`
  const image = trip.images[0]?.url
  return {
    title: trip.title,
    description,
    openGraph: { title: trip.title, description, images: image ? [image] : [] },
  }
}

export default async function TripPage({ params }: Props) {
  const [{ trip, departures }, account] = await Promise.all([params.then((p) => loadTrip(p.slug)), currentAccount()])
  const staff = Boolean(account && account.role !== "traveller")
  const saved = account
    ? Boolean((await (await createClient()).from("wishlists").select("trip_id").eq("trip_id", trip.id).maybeSingle()).data)
    : false
  const [main, ...others] = trip.images
  const facts: [string, string][] = [
    ["Duration", `${trip.duration_days} days, ${trip.duration_nights} nights`],
    ["Group size", trip.group_size_max ? `Up to ${trip.group_size_max}` : "Not set"],
    ["Effort", trip.effort],
    ["Destination", [trip.destination?.name, trip.destination?.region].filter(Boolean).join(", ")],
  ]

  return (
    <div className="ti-wrap" style={{ paddingTop: 20, paddingBottom: 48, display: "grid", gap: 24 }}>
      <nav aria-label="Breadcrumb" className="ti-crumbs">
        {staff ? trip.destination?.name : <><Link href="/trips">Find trips</Link> › <Link href={`/trips?destination=${trip.destination?.slug}`}>{trip.destination?.name}</Link></>} › {trip.title}
      </nav>
      {trip.status !== "approved" && <Banner tone="warn" compact title="This trip is not currently open to the public." />}

      <div style={{ display: "grid", gap: 8, gridTemplateColumns: others.length ? "repeat(auto-fit, minmax(280px, 1fr))" : "1fr" }}>
        {main && (
          <div style={{ position: "relative", height: 380, borderRadius: "var(--radius-xl)", overflow: "hidden" }}>
            <Image src={main.url} alt={main.alt || trip.title} fill loading="eager" fetchPriority="high" quality={60} sizes="(max-width: 720px) 90vw, 66vw" style={{ objectFit: "cover" }} />
            {!staff && <SaveButton tripId={trip.id} initiallySaved={saved} signedIn={Boolean(account)} />}
          </div>
        )}
        {others.length > 0 && (
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 1fr" }}>
            {others.slice(0, 4).map((image) => (
              <div key={image.url} style={{ position: "relative", minHeight: 186, borderRadius: "var(--radius-lg)", overflow: "hidden" }}>
                <Image src={image.url} alt={image.alt || ""} fill fetchPriority="low" quality={60} sizes="(max-width: 720px) 40vw, 17vw" style={{ objectFit: "cover" }} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: "grid", gap: 32, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", alignItems: "start" }}>
        <div style={{ display: "grid", gap: 24, gridColumn: "span 1" }}>
          <div className="ti-thead">
            <p className="ti-muted">Run by <Link href={`/trips/${trip.slug}#operator`}>{trip.operator?.name}</Link></p>
            <h1>{trip.title}</h1>
            <div className="ti-tags">
              <Tag tone="info">
                {trip.reviews.length ? `${trip.reviews.length} ${trip.reviews.length === 1 ? "review" : "reviews"}` : "No reviews yet"}
              </Tag>
            </div>
            <dl className="ti-kv">
              {facts.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </div>
          <p>{trip.description}</p>
          <section aria-labelledby="plan"><h2 id="plan">Day by day</h2><Itinerary days={trip.days} /></section>
          <section aria-labelledby="price"><h2 id="price">What the price covers</h2><InclusionList items={trip.inclusions} /></section>
          <section aria-labelledby="cancel"><h2 id="cancel">If you cancel</h2><p style={{ whiteSpace: "pre-line" }}>{trip.cancellation_policy}</p></section>
          <section aria-labelledby="operator" className="ti-panel">
            <h2 id="operator">{trip.operator?.name}</h2>
            <p>{trip.operator?.about || "This operator has not added a description yet."}</p>
          </section>
          <section aria-labelledby="reviews">
            <h2 id="reviews">Reviews</h2>
            {trip.reviews.length === 0 ? <p className="ti-muted">No reviews yet. Only travellers who completed this trip can write one.</p> : (
              <ul style={{ display: "grid", gap: 12 }}>
                {trip.reviews.map((review) => (
                  <li key={review.created_at} className="ti-panel">
                    <b>{review.author_name}</b> · {review.rating} of 5<p>{review.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <aside aria-label="Book this trip" style={{ position: "sticky", top: 16, maxWidth: 420, width: "100%", justifySelf: "end" }}>
          {staff ? (
            <div className="ti-buy"><p><b>Preview</b></p><p>This is what travellers see. Booking needs a traveller account.</p></div>
          ) : (
          <BuyBox departures={departures} operator={trip.operator?.name ?? "the operator"} phone={trip.operator?.support_phone ?? ""}
              rooms={trip.rooms.map((r) => ({ id: r.id, name: r.name, extra: r.extra_price }))} />
          )}
        </aside>
      </div>
    </div>
  )
}
