import { signedIn } from "@/lib/api"
import { requireAdmin, reviewQueue } from "@/lib/services/admin"

export const GET = signedIn({}, async ({ db }) => {
  await requireAdmin(db)
  return reviewQueue(db)
})
