import { body, idParam, signedIn } from "@/lib/api"
import { reviewTrip } from "@/lib/services/admin"
import { tripReviewSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  reviewTrip(context.db, idParam(context), await body(context.request, tripReviewSchema)),
)
