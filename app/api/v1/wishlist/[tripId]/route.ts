import { idParam, signedIn } from "@/lib/api"
import { addToWishlist, removeFromWishlist } from "@/lib/services/traveller"

export const PUT = signedIn({}, (context) => addToWishlist(context.db, idParam(context, "tripId")))
export const DELETE = signedIn({}, (context) => removeFromWishlist(context.db, idParam(context, "tripId")))
