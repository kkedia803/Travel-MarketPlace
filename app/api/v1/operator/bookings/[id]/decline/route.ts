import { body, idParam, signedIn } from "@/lib/api"
import { respondToBooking } from "@/lib/services/operator"
import { noteSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  respondToBooking(context.db, idParam(context), false, (await body(context.request, noteSchema)).reason),
)
