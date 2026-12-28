import "server-only"
import { unstable_cache } from "next/cache"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/lib/database.types"
import { publicEnv } from "@/lib/env"
import { getPlaces, searchTrips } from "@/lib/services/catalog"
import { searchSchema } from "@/lib/validation"

/**
 * What the home page shows is public and the same for everyone, so it is read without
 * any sign-in and reused for a minute. A newly approved trip appears within that minute.
 */
export const homeData = unstable_cache(
  async (destinations: string[]) => {
    const env = publicEnv()
    const db = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const [places, soon, byDestination] = await Promise.all([
      getPlaces(db),
      searchTrips(db, searchSchema.parse({})),
      Promise.all(destinations.map((destination) => searchTrips(db, searchSchema.parse({ destination, sort: "price_low" })))),
    ])
    return { places, soon, byDestination: byDestination.map((r) => ({ total: r.total, from: r.trips[0]?.final_price })) }
  },
  ["home-v1"],
  { revalidate: 60 },
)
