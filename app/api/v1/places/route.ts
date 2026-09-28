import { handle } from "@/lib/api"
import { getPlaces } from "@/lib/services/catalog"

export const GET = handle({}, ({ db }) => getPlaces(db))
