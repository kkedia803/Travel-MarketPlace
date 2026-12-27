import { idParam, signedIn } from "@/lib/api"
import { unsuspendTrip } from "@/lib/services/admin"

export const POST = signedIn({}, (context) => unsuspendTrip(context.db, idParam(context)))
