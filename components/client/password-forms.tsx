"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/client/button"
import { Banner, Field } from "@/components/ui"
import { browserClient } from "@/lib/supabase/browser"

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false)
  const [limited, setLimited] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get("email"))
    const { error } = await browserClient().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/reset-password` })
    if (error?.status === 429) return setLimited(true)
    // The same answer either way, so this cannot be used to find out who has an account.
    setSent(true)
  }
  if (sent) return <Banner title="Check your email">If an account exists for that address, a reset link is on its way.</Banner>
  return (
    <form method="post" className="ti-auth-form" onSubmit={submit}>
      <h1>Reset your password</h1>
      {limited && <Banner tone="danger" compact title="Too many attempts. Please wait a few minutes." />}
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <Button type="submit" size="lg" block>Send reset link</Button>
    </form>
  )
}

export function ResetPasswordForm() {
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string }>()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get("password"))
    const { error } = await browserClient().auth.updateUser({ password })
    setMessage(error ? { tone: "danger", text: error.message } : { tone: "success", text: "Your password has been changed." })
  }
  return (
    <form method="post" className="ti-auth-form" onSubmit={submit}>
      <h1>Choose a new password</h1>
      {message && <Banner tone={message.tone} compact title={message.text} />}
      <Field label="New password" name="password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" />
      <Button type="submit" size="lg" block>Change password</Button>
    </form>
  )
}
