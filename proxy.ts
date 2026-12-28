import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return response

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        for (const { name, value } of toSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options)
        // A response that carries a session must never be cached and served to someone else.
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value)
      },
    },
  })

  // Refreshes an expired session and nothing else. getSession only goes to the network when the
  // token has expired; every link on a page is pre-loaded through here, so it must stay cheap.
  // Access checks happen where data is read, where the database verifies the token.
  await supabase.auth.getSession()
  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.png|placeholder|api/health).*)"],
}
