import { body, idParam, signedIn } from "@/lib/api"
import { cancelBooking } from "@/lib/services/traveller"
import { optionalNoteSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  cancelBooking(context.db, idParam(context), (await body(context.request, optionalNoteSchema)).reason),
)
