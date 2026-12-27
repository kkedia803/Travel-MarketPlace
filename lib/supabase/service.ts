import "server-only"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/lib/database.types"
import { publicEnv } from "@/lib/env"
import { serverEnv } from "@/lib/env.server"

/** Bypasses row level security. Use only for rate limits, jobs, contact messages and emails. */
export function serviceClient() {
  return createClient<Database>(publicEnv().NEXT_PUBLIC_SUPABASE_URL, serverEnv.serviceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
