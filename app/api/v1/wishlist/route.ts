import { signedIn } from "@/lib/api"
import { myWishlist } from "@/lib/services/traveller"

export const GET = signedIn({}, ({ db }) => myWishlist(db))
