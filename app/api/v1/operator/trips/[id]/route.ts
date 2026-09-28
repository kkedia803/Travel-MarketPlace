import { body, idParam, signedIn } from "@/lib/api"
import { deleteTrip, myTrip, requireOperator, updateTrip } from "@/lib/services/operator"
import { tripUpdateSchema } from "@/lib/validation"

export const GET = signedIn({}, async (context) =>
  myTrip(context.db, (await requireOperator(context.db, context.user.id)).id, idParam(context)),
)
export const PATCH = signedIn({}, async (context) => {
  const operator = await requireOperator(context.db, context.user.id)
  return updateTrip(context.db, operator.id, idParam(context), await body(context.request, tripUpdateSchema))
})
export const DELETE = signedIn({}, (context) => deleteTrip(context.db, idParam(context)))
