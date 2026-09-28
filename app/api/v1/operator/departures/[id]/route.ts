import { body, idParam, signedIn } from "@/lib/api"
import { updateDeparture } from "@/lib/services/operator"
import { departureUpdateSchema } from "@/lib/validation"

export const PATCH = signedIn({}, async (context) =>
  updateDeparture(context.db, idParam(context), await body(context.request, departureUpdateSchema)),
)
