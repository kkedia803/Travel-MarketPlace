import { body, signedIn } from "@/lib/api"
import { createTrip, myTrips, requireOperator } from "@/lib/services/operator"
import { tripCreateSchema } from "@/lib/validation"

export const GET = signedIn({}, async ({ db }) => myTrips(db, (await requireOperator(db)).id))
export const POST = signedIn({ limit: { name: "trip", max: 30, windowSeconds: 3600 } }, async ({ db, request }) => {
  const operator = await requireOperator(db)
  return createTrip(db, operator.id, await body(request, tripCreateSchema))
})
