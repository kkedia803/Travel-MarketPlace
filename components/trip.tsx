import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { Icon, type IconName } from "@/components/icon"
import { ButtonLink, DateTag, Tag } from "@/components/ui"
import { formatRupees } from "@/lib/money"

const CARD_INCLUSIONS: [string, IconName, string][] = [
  ["stay", "bed", "Stay"], ["meals", "meal", "Meals"], ["transport", "bus", "Transport"], ["captain", "captain", "Trip captain"],
]

export type CardTrip = {
  slug: string
  title: string
  operator: string
  image: string | null
  date: string | null
  city: string | null
  days: number
  nights: number
  price: number
  finalPrice: number
  discountPercent: number
  dateCount: number
  inclusions: string[]
}

export function TripCard({ trip, saveButton, compare }: { trip: CardTrip; saveButton?: ReactNode; compare?: ReactNode }) {
  const more = trip.dateCount - 1
  return (
    <article className="ti-card">
      <div className="ti-card-ph">
        {trip.image && <Image src={trip.image} alt="" fill sizes="(max-width: 720px) 50vw, 25vw" style={{ objectFit: "cover" }} />}
        {trip.date && <DateTag date={trip.date} />}
        {saveButton}
        {trip.discountPercent > 0 && <Tag tone="offer">{trip.discountPercent}% off by operator</Tag>}
      </div>
      <div className="ti-card-bd">
        <div className="ti-card-op">{trip.operator}</div>
        <h3><Link href={`/trips/${trip.slug}`}>{trip.title}</Link></h3>
        <div className="ti-card-meta">
          {trip.days}D/{trip.nights}N{trip.city ? ` · from ${trip.city}` : ""}
        </div>
        <ul className="ti-inc">
          {CARD_INCLUSIONS.map(([kind, icon, label]) => {
            const has = trip.inclusions.includes(kind)
            const text = `${label} ${has ? "included" : "not included"}`
            return (
              <li key={kind} title={text}>
                <span className={has ? "" : "no"} role="img" aria-label={text}><Icon name={icon} size={14} stroke={2.2} /></span>
              </li>
            )
          })}
        </ul>
        <div className="ti-price">
          <b>{formatRupees(trip.finalPrice)}</b>
          {trip.discountPercent > 0 && <s>{formatRupees(trip.price)}</s>}
          <small>/ person</small>
        </div>
      </div>
      <div className="ti-card-ft">
        {compare ?? <span className="ti-card-more">{more > 0 ? `+${more} more ${more === 1 ? "date" : "dates"}` : "1 date"}</span>}
        <ButtonLink href={`/trips/${trip.slug}`} variant="dark" size="sm">View trip</ButtonLink>
      </div>
    </article>
  )
}

export function TripGrid({ children, columns = 4 }: { children: ReactNode; columns?: 3 | 4 }) {
  return <div className={`ti-grid ti-grid--${columns}`}>{children}</div>
}

export function Itinerary({ days }: { days: { day_number: number; title: string; description: string | null }[] }) {
  return (
    <ol className="ti-itin">
      {days.map((day) => (
        <li key={day.day_number}>
          <span className="ti-day">Day<b>{day.day_number}</b></span>
          <div>
            <h4>{day.title}</h4>
            {day.description && <p>{day.description}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

export const INCLUSION_LABELS: Record<string, string> = {
  stay: "Stay", meals: "Meals", transport: "Transport", captain: "Trip captain", first_aid: "First aid",
  tickets: "Entry tickets", camping: "Camping", luggage: "Luggage support", trek_lead: "Trek lead",
}

export function InclusionList({ items }: { items: { kind: string; included: boolean; detail: string | null }[] }) {
  const column = (included: boolean, title: string) => (
    <div className={`ti-incbox ${included ? "yes" : "no"}`}>
      <h4>{title}</h4>
      <ul>
        {items.filter((item) => item.included === included).map((item) => (
          <li key={item.kind}>
            <Icon name={included ? "check" : "plus"} size={15} stroke={3} />
            {INCLUSION_LABELS[item.kind] ?? item.kind}{item.detail ? `: ${item.detail}` : ""}
          </li>
        ))}
      </ul>
    </div>
  )
  return <div className="ti-incl">{column(true, "In the price")}{column(false, "You still pay")}</div>
}
