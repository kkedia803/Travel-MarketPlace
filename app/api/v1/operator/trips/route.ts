import { body, signedIn } from "@/lib/api"
import { createTrip, myTrips, requireOperator } from "@/lib/services/operator"
import { tripCreateSchema } from "@/lib/validation"

export const GET = signedIn({}, async ({ db, user }) => myTrips(db, (await requireOperator(db, user.id)).id))
export const POST = signedIn({ limit: { name: "trip", max: 30, windowSeconds: 3600 } }, async ({ db, user, request }) => {
  const operator = await requireOperator(db, user.id)
  return createTrip(db, operator.id, await body(request, tripCreateSchema))
})
