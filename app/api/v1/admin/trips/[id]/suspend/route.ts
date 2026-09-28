import { body, idParam, signedIn } from "@/lib/api"
import { suspendTrip } from "@/lib/services/admin"
import { noteSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  suspendTrip(context.db, idParam(context), (await body(context.request, noteSchema)).reason),
)
