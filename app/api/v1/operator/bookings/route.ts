import { signedIn } from "@/lib/api"
import { operatorBookings, requireOperator } from "@/lib/services/operator"

export const GET = signedIn({}, async ({ db, user }) => operatorBookings(db, (await requireOperator(db, user.id)).id))
