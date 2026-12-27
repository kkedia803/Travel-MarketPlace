import { z } from "zod"
import { body, idParam, signedIn } from "@/lib/api"
import { pauseTrip } from "@/lib/services/operator"

const schema = z.strictObject({ paused: z.boolean() })
export const POST = signedIn({}, async (context) =>
  pauseTrip(context.db, idParam(context), (await body(context.request, schema)).paused),
)
