"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { send } from "@/components/client/api"
import { Button } from "@/components/client/button"
import { Banner, Field } from "@/components/ui"
import { browserClient } from "@/lib/supabase/browser"

export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  const router = useRouter()
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string }>()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const result = await send("PATCH", "/me", {
      fullName: String(form.get("fullName")), phone: String(form.get("phone")).trim() || null,
    })
    setMessage(result.error ? { tone: "danger", text: result.error.message } : { tone: "success", text: "Saved." })
    if (!result.error) router.refresh()
  }
  return (
    <form method="post" className="ti-panel" onSubmit={submit} style={{ display: "grid", gap: 12 }}>
      {message && <Banner tone={message.tone} compact title={message.text} />}
      <Field label="Email" value={email} readOnly />
      <Field label="Full name" name="fullName" defaultValue={fullName} required minLength={2} />
      <Field label="Phone" name="phone" type="tel" defaultValue={phone} />
      <Button type="submit">Save</Button>
    </form>
  )
}

export function SignOutButton() {
  async function signOut() {
    await browserClient().auth.signOut()
    // A full load clears everything rendered for the signed-in person.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.assign("/")
  }
  return <Button variant="secondary" onClick={signOut}>Sign out</Button>
}
