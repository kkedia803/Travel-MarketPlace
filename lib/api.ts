import "server-only"
import { createClient as createTokenClient, type SupabaseClient, type User } from "@supabase/supabase-js"
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import type { Database } from "@/lib/database.types"
import { publicEnv } from "@/lib/env"
import { serverEnv } from "@/lib/env.server"
import { AppError, unwrap } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import { serviceClient } from "@/lib/supabase/service"

export type Db = SupabaseClient<Database>
export type Context = {
  request: NextRequest
  db: Db
  user: User | null
  params: Record<string, string>
}
type SignedIn = Context & { user: User }

type Options = {
  /** Requests allowed per window, counted per signed-in user or per address. */
  limit?: { name: string; max: number; windowSeconds: number }
}

/** A cookie session, or a bearer token so that a future app can use the same API. */
async function connect(request: NextRequest): Promise<{ db: Db; user: User | null; viaCookie: boolean }> {
  const header = request.headers.get("authorization")
  if (header?.startsWith("Bearer ")) {
    const env = publicEnv()
    const db = createTokenClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: header } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data } = await db.auth.getUser(header.slice(7))
    if (!data.user) throw new AppError(401, "not_signed_in", "Please sign in.")
    return { db, user: data.user, viaCookie: false }
  }
  const db = (await createClient()) as unknown as Db
  const { data } = await db.auth.getUser()
  return { db, user: data.user, viaCookie: true }
}

/** Refuses writes that a browser sent from another site. */
function checkOrigin(request: NextRequest) {
  const origin = request.headers.get("origin")
  if (!origin) return
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  if (URL.parse(origin)?.host !== host) throw new AppError(403, "forbidden", "Cross-site request refused.")
}

async function rateLimit(request: NextRequest, user: User | null, limit: NonNullable<Options["limit"]>) {
  // The hosting platform appends the real address last; earlier entries can be forged.
  const address = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
  const key = `${limit.name}:${user?.id ?? address ?? "unknown"}`
  const allowed = unwrap(
    await serviceClient().rpc("check_rate_limit", { p_key: key, p_limit: limit.max, p_window_seconds: limit.windowSeconds }),
  )
  if (!allowed) throw new AppError(429, "rate_limited", "Too many requests. Please try again later.")
}

export function handle(options: Options, run: (context: Context) => Promise<unknown>) {
  return async (request: NextRequest, route: { params: Promise<Record<string, string>> }) => {
    try {
      const { db, user, viaCookie } = await connect(request)
      if (viaCookie && request.method !== "GET") checkOrigin(request)
      if (options.limit) await rateLimit(request, user, options.limit)
      const result = await run({ request, db, user, params: (await route.params) ?? {} })
      return NextResponse.json({ data: result ?? null }, { status: request.method === "POST" ? 201 : 200 })
    } catch (error) {
      return errorResponse(error)
    }
  }
}

export function signedIn(options: Options, run: (context: SignedIn) => Promise<unknown>) {
  return handle(options, async (context) => {
    if (!context.user) throw new AppError(401, "not_signed_in", "Please sign in.")
    return run(context as SignedIn)
  })
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message, fields: error.fields } },
      { status: error.status },
    )
  }
  console.error(error)
  return NextResponse.json({ error: { code: "server_error", message: "Something went wrong." } }, { status: 500 })
}

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  const fields = Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]))
  throw new AppError(422, "invalid", "Please check the highlighted fields.", fields)
}

export async function body<T extends z.ZodType>(request: NextRequest, schema: T): Promise<z.infer<T>> {
  if (Number(request.headers.get("content-length") ?? 0) > 200_000) {
    throw new AppError(413, "too_large", "That request is too large.")
  }
  let json: unknown
  try {
    const raw = await request.text()
    json = raw ? JSON.parse(raw) : {}
  } catch {
    throw new AppError(400, "bad_json", "The request is not valid JSON.")
  }
  return parse(schema, json)
}

export function idParam(context: Context, name = "id") {
  const result = z.uuid().safeParse(context.params[name])
  if (!result.success) throw new AppError(404, "not_found", "Not found.")
  return result.data
}

export async function verifyCaptcha(token: string | undefined) {
  const secret = serverEnv.turnstileSecret()
  if (!secret) return
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token ?? "" }),
  })
  const result = (await response.json()) as { success?: boolean }
  if (!result.success) throw new AppError(422, "captcha", "Please complete the verification.")
}
