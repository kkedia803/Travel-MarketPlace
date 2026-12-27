import { handle } from "@/lib/api"
import { getTrip } from "@/lib/services/catalog"

export const GET = handle({}, ({ db, params }) => getTrip(db, params.slug ?? ""))
