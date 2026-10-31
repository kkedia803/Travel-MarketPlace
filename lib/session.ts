import "server-only"
import { cache } from "react"
import { createClient } from "@/lib/supabase/server"

export type Account = { id: string; email: string; fullName: string | null; firstName: string; role: "traveller" | "operator" | "admin"; phone: string | null }

type Claims = { sub?: string; email?: string }

function readClaims(token: string): Claims {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString()) as Claims
  } catch {
    return {}
  }
}

/**
 * The signed-in person, or null. Cached for the length of one request.
 *
 * The token from the cookie is read without checking it here, then used to fetch the profile:
 * the database verifies the signature, so a forged or expired token returns nothing.
 * That is one round trip instead of two.
 */
export const currentAccount = cache(async (): Promise<Account | null> => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null
  const db = await createClient()
  const { data } = await db.auth.getSession()
  const token = data.session?.access_token
  if (!token) return null
  const claims = readClaims(token)
  if (!claims.sub) return null
  const { data: profile } = await db.from("profiles").select("full_name, phone, role").eq("id", claims.sub).maybeSingle()
  if (!profile) return null
  return {
    id: claims.sub,
    email: claims.email ?? "",
    fullName: profile.full_name,
    firstName: profile.full_name?.split(" ")[0] || "Account",
    role: profile.role,
    phone: profile.phone,
  }
})
