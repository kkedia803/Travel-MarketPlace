import { body, signedIn } from "@/lib/api"
import { signUpload } from "@/lib/services/operator"
import { uploadSchema } from "@/lib/validation"

export const POST = signedIn({ limit: { name: "upload", max: 60, windowSeconds: 3600 } }, async ({ db, user, request }) =>
  signUpload(db, user.id, await body(request, uploadSchema)),
)
