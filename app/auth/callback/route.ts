import { NextResponse, type NextRequest } from "next/server"
import { safeNext } from "@/lib/redirects"
import { createClient } from "@/lib/supabase/server"

/** Completes email links and Google sign-in. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get("code")
  if (code) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(safeNext(searchParams.get("next")), origin))
  }
  return NextResponse.redirect(new URL("/sign-in", origin))
}
