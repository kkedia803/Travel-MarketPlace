import { body, idParam, signedIn } from "@/lib/api"
import { addDeparture } from "@/lib/services/operator"
import { departureCreateSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  addDeparture(context.db, idParam(context), await body(context.request, departureCreateSchema)),
)
