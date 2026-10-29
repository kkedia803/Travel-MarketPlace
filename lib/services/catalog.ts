import "server-only"
import type { z } from "zod"
import type { Db } from "@/lib/api"
import { AppError, unwrap } from "@/lib/errors"
import type { searchSchema } from "@/lib/validation"

export const PAGE_SIZE = 24

export async function searchTrips(db: Db, filters: z.infer<typeof searchSchema>) {
  const rows = unwrap(
    await db.rpc("search_trips", {
      p_destination: filters.destination, p_city: filters.city, p_category: filters.category,
      p_max_price: filters.maxPrice, p_from: filters.from, p_to: filters.to, p_sort: filters.sort,
      p_limit: PAGE_SIZE, p_offset: (filters.page - 1) * PAGE_SIZE,
    }),
  )
  return { trips: rows, total: rows[0]?.total_count ?? 0, page: filters.page, pageSize: PAGE_SIZE }
}

export async function getTrip(db: Db, slug: string) {
  const trip = unwrap(
    await db
      .from("trips")
      .select(
        `id, slug, title, description, category, effort, duration_days, duration_nights, group_size_max,
         cancellation_policy, status,
         destination:destinations(slug, name, region, country),
         operator:operators(id, slug, name, about, logo_url, support_phone, status),
         days:trip_days(day_number, title, description),
         images:trip_images(url, alt, position),
         inclusions:trip_inclusions(kind, included, detail),
         rooms:room_options(id, name, extra_price),
         departures(id, start_date, price, discount_percent, capacity, seats_taken, pickup_point, status, city:cities(slug, name)),
         reviews(author_name, rating, body, created_at)`,
      )
      .eq("slug", slug)
      .eq("reviews.hidden", false)
      .order("day_number", { referencedTable: "trip_days" })
      .order("position", { referencedTable: "trip_images" })
      .order("start_date", { referencedTable: "departures" })
      .maybeSingle(),
  )
  if (!trip) throw new AppError(404, "not_found", "Not found.")
  return trip
}

export async function getOperator(db: Db, slug: string) {
  const operator = unwrap(
    await db.from("operators").select("id, slug, name, about, logo_url, support_phone").eq("slug", slug).eq("status", "verified").maybeSingle(),
  )
  if (!operator) throw new AppError(404, "not_found", "Not found.")
  const trips = unwrap(
    await db.from("trips").select("slug, title, duration_days, images:trip_images(url, alt)").eq("operator_id", operator.id).eq("status", "approved"),
  )
  return { ...operator, trips }
}

export async function getPlaces(db: Db) {
  const [destinations, cities] = await Promise.all([
    db.from("destinations").select("id, slug, name, region, country").order("name"),
    db.from("cities").select("id, slug, name").order("name"),
  ])
  return { destinations: unwrap(destinations), cities: unwrap(cities) }
}
