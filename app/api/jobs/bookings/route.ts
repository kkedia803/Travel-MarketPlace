import { timingSafeEqual } from "node:crypto"
import { errorResponse } from "@/lib/api"
import { serverEnv } from "@/lib/env.server"
import { AppError, unwrap } from "@/lib/errors"
import { serviceClient } from "@/lib/supabase/service"

/** Called on a schedule: expires unanswered requests and completes past trips. */
export async function GET(request: Request) {
  try {
    const secret = serverEnv.cronSecret()
    const given = Buffer.from(request.headers.get("authorization") ?? "")
    const expected = Buffer.from(`Bearer ${secret}`)
    if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new AppError(401, "not_signed_in", "Not allowed.")
    }
    const rows = unwrap(await serviceClient().rpc("run_booking_jobs"))
    return Response.json({ data: rows[0] })
  } catch (error) {
    return errorResponse(error)
  }
}
