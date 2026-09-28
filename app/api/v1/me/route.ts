import { body, signedIn } from "@/lib/api"
import { getMe, updateMe } from "@/lib/services/traveller"
import { profileSchema } from "@/lib/validation"

export const GET = signedIn({}, ({ db, user }) => getMe(db, user.id))
export const PATCH = signedIn({}, async ({ db, user, request }) => updateMe(db, user.id, await body(request, profileSchema)))
