import { body, idParam, signedIn } from "@/lib/api"
import { proposeRevision } from "@/lib/services/operator"
import { revisionSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  proposeRevision(context.db, idParam(context), await body(context.request, revisionSchema)),
)
