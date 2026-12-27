import "server-only"
import { cache } from "react"
import { notFound } from "next/navigation"
import { isPlainDate, todayInIndia } from "@/lib/dates"
import { AppError } from "@/lib/errors"
import { getTrip } from "@/lib/services/catalog"
import { createClient } from "@/lib/supabase/server"

export const loadTrip = cache(async (slug: string) => {
  try {
    const trip = await getTrip(await createClient(), slug)
    const today = todayInIndia()
    const departures = trip.departures.flatMap((d) =>
      trip.status === "approved" && d.status === "open" && d.start_date > today && d.seats_taken < d.capacity && isPlainDate(d.start_date)
        ? [{
            id: d.id, date: d.start_date, city: d.city?.name ?? "", price: d.price, discount: d.discount_percent,
            seatsLeft: d.capacity - d.seats_taken, pickup: d.pickup_point,
          }]
        : [],
    )
    return { trip, departures }
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound()
    throw error
  }
})
