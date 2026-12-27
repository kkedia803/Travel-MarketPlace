import { idParam, signedIn } from "@/lib/api"
import { respondToBooking } from "@/lib/services/operator"

export const POST = signedIn({}, (context) => respondToBooking(context.db, idParam(context), true))
