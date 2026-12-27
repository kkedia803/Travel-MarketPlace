"use client"

import { useState, type FormEvent } from "react"
import { send } from "@/components/client/api"
import { Button } from "@/components/client/button"
import { Banner, Field } from "@/components/ui"

export function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<{ tone: "success" | "danger"; text: string }>()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    const element = event.currentTarget
    const result = await send("POST", "/contact", Object.fromEntries(new FormData(element)))
    if (result.error) {
      setErrors(result.error.fields ?? {})
      setStatus({ tone: "danger", text: result.error.message })
    } else {
      element.reset()
      setStatus({ tone: "success", text: "Thanks, your message has been sent." })
    }
  }
  return (
    <form method="post" onSubmit={submit} className="ti-panel" style={{ display: "grid", gap: 12 }}>
      {status && <Banner tone={status.tone} compact title={status.text} />}
      <Field label="Your name" name="name" required minLength={2} error={errors.name} />
      <Field label="Email" name="email" type="email" required error={errors.email} />
      <Field label="Subject" name="subject" required error={errors.subject} />
      <Field label="Message" name="message" as="textarea" rows={6} required minLength={10} error={errors.message} />
      <Button type="submit">Send message</Button>
    </form>
  )
}
