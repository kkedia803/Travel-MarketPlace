import { body, handle } from "@/lib/api"
import { unwrap } from "@/lib/errors"
import { serviceClient } from "@/lib/supabase/service"
import { contactSchema } from "@/lib/validation"

export const POST = handle({ limit: { name: "contact", max: 5, windowSeconds: 3600 } }, async ({ request }) => {
  const message = await body(request, contactSchema)
  unwrap(await serviceClient().from("contact_messages").insert(message))
  return { received: true }
})
