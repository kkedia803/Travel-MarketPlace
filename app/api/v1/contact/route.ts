import { body, handle, verifyCaptcha } from "@/lib/api"
import { unwrap } from "@/lib/errors"
import { serviceClient } from "@/lib/supabase/service"
import { contactSchema } from "@/lib/validation"

export const POST = handle({ limit: { name: "contact", max: 5, windowSeconds: 3600 } }, async ({ request }) => {
  const { captchaToken, ...message } = await body(request, contactSchema)
  await verifyCaptcha(captchaToken)
  unwrap(await serviceClient().from("contact_messages").insert(message))
  return { received: true }
})
