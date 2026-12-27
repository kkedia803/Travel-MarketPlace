import { handle } from "@/lib/api"
import { getOperator } from "@/lib/services/catalog"

export const GET = handle({}, ({ db, params }) => getOperator(db, params.slug ?? ""))
