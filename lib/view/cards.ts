import type { searchTrips } from "@/lib/services/catalog"
import type { CardTrip } from "@/components/trip"

export function toCard(row: Awaited<ReturnType<typeof searchTrips>>["trips"][number]): CardTrip {
  return {
    slug: row.slug, title: row.title, operator: row.operator_name, image: row.image_url, date: row.start_date,
    city: row.city, days: row.duration_days, nights: row.duration_nights, price: row.price,
    finalPrice: row.final_price, discountPercent: row.discount_percent, dateCount: row.date_count,
    inclusions: row.inclusions,
  }
}

/** The next twelve months, for the "When" filter. */
export function monthOptions(today: string) {
  const [year, month] = today.split("-").map(Number) as [number, number]
  return Array.from({ length: 12 }, (_, offset) => {
    const date = new Date(Date.UTC(year, month - 1 + offset, 1))
    return {
      value: date.toISOString().slice(0, 7),
      label: new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", month: "long", year: "numeric" }).format(date),
    }
  })
}

export function monthRange(value: string | undefined) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value ?? "")
  if (!match) return {}
  const last = new Date(Date.UTC(Number(match[1]), Number(match[2]), 0)).getUTCDate()
  return { from: `${value}-01`, to: `${value}-${last}` }
}
