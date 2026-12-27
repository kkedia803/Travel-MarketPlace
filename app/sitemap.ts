import type { MetadataRoute } from "next"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/lib/database.types"
import { publicEnv } from "@/lib/env"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  const env = publicEnv()
  const db = createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  const { data } = await db.from("trips").select("slug, updated_at").eq("status", "approved").limit(5000)
  return [
    ...["", "/trips", "/about", "/contact"].map((path) => ({ url: `${site}${path}` })),
    ...(data ?? []).map((t) => ({ url: `${site}/trips/${t.slug}`, lastModified: t.updated_at })),
  ]
}
