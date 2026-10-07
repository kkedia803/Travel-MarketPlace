import { signedIn } from "@/lib/api"
import { operatorBookings, requireOperator } from "@/lib/services/operator"

export const GET = signedIn({}, async ({ db }) => operatorBookings(db, (await requireOperator(db)).id))
