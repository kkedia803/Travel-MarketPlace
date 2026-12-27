import { handle, parse } from "@/lib/api"
import { searchTrips } from "@/lib/services/catalog"
import { searchSchema } from "@/lib/validation"

export const GET = handle({}, ({ db, request }) =>
  searchTrips(db, parse(searchSchema, Object.fromEntries(request.nextUrl.searchParams))),
)
