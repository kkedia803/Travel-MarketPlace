import { body, idParam, signedIn } from "@/lib/api"
import { setReviewHidden } from "@/lib/services/admin"
import { reviewVisibilitySchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  setReviewHidden(context.db, idParam(context), (await body(context.request, reviewVisibilitySchema)).hidden),
)
