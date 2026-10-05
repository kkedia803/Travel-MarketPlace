import "server-only"
import { cache } from "react"
import { createClient } from "@/lib/supabase/server"

export type Account = { id: string; email: string; fullName: string | null; firstName: string; role: "traveller" | "operator" | "admin"; phone: string | null }

/** The signed-in person, or null. Cached for the length of one request. */
export const currentAccount = cache(async (): Promise<Account | null> => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null
  const db = await createClient()
  const { data } = await db.auth.getUser()
  if (!data.user) return null
  const { data: profile } = await db.from("profiles").select("full_name, phone, role").eq("id", data.user.id).maybeSingle()
  if (!profile) return null
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    fullName: profile.full_name,
    firstName: profile.full_name?.split(" ")[0] || "Account",
    role: profile.role,
    phone: profile.phone,
  }
})
