import { body, signedIn } from "@/lib/api"
import { applyAsOperator, myOperator, updateOperator } from "@/lib/services/operator"
import { operatorSchema, operatorUpdateSchema } from "@/lib/validation"

export const GET = signedIn({}, ({ db }) => myOperator(db))
export const POST = signedIn({ limit: { name: "apply", max: 5, windowSeconds: 3600 } }, async ({ db, request }) =>
  applyAsOperator(db, await body(request, operatorSchema)),
)
export const PATCH = signedIn({}, async ({ db, request }) => updateOperator(db, await body(request, operatorUpdateSchema)))
