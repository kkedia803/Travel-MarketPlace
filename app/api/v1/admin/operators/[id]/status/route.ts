import { body, idParam, signedIn } from "@/lib/api"
import { setOperatorStatus } from "@/lib/services/admin"
import { operatorStatusSchema } from "@/lib/validation"

export const POST = signedIn({}, async (context) =>
  setOperatorStatus(context.db, idParam(context), await body(context.request, operatorStatusSchema)),
)
