import { body, signedIn } from "@/lib/api"
import { applyAsOperator, myOperator } from "@/lib/services/operator"
import { operatorSchema } from "@/lib/validation"

export const GET = signedIn({}, ({ db, user }) => myOperator(db, user.id))
export const POST = signedIn({ limit: { name: "apply", max: 5, windowSeconds: 3600 } }, async ({ db, request }) =>
  applyAsOperator(db, await body(request, operatorSchema)),
)
