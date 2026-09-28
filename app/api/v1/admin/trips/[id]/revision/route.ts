import { body, idParam, signedIn } from "@/lib/api"
import { reviewRevision } from "@/lib/services/admin"
import { tripReviewSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  reviewRevision(context.db, idParam(context), await body(context.request, tripReviewSchema)),
)
