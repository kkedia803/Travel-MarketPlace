import { body, idParam, signedIn } from "@/lib/api"
import { reviewBooking } from "@/lib/services/traveller"
import { reviewSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  reviewBooking(context.db, idParam(context), await body(context.request, reviewSchema)),
)
