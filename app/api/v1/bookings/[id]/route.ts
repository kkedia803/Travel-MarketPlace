import { idParam, signedIn } from "@/lib/api"
import { myBooking } from "@/lib/services/traveller"

export const GET = signedIn({}, (context) => myBooking(context.db, context.user.id, idParam(context)))
