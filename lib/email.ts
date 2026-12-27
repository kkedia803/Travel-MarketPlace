import "server-only"
import { serverEnv } from "@/lib/env.server"

export type Email = { to: string; subject: string; text: string }

/**
 * Sends a plain-text email. A failure is logged and never undoes the action that triggered it.
 * Locally, EMAIL_CAPTURE_URL points at the mail catcher that ships with the Supabase stack.
 */
export async function sendEmail({ to, subject, text }: Email) {
  try {
    const capture = serverEnv.emailCaptureUrl()
    const resend = serverEnv.resendKey()
    let response: Response
    if (capture) {
      response = await fetch(`${capture}/api/v1/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ From: { Email: "no-reply@example.test" }, To: [{ Email: to }], Subject: subject, Text: text }),
      })
    } else if (resend) {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resend}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: serverEnv.emailFrom(), to, subject, text }),
      })
    } else {
      console.warn(`Email not sent (no provider configured): ${subject}`)
      return
    }
    if (!response.ok) console.error(`Email provider returned ${response.status} for: ${subject}`)
  } catch (error) {
    console.error("Email failed:", error instanceof Error ? error.message : error)
  }
}
