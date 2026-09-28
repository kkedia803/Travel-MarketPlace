import { idParam, signedIn } from "@/lib/api"
import { submitTrip } from "@/lib/services/operator"

export const POST = signedIn({}, (context) => submitTrip(context.db, idParam(context)))
