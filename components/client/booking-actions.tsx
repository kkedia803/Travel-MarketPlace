"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { send } from "@/components/client/api"
import { Button } from "@/components/client/button"
import { Banner, Field } from "@/components/ui"

export function CancelBooking({ id }: { id: string }) {
  const router = useRouter()
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function cancel() {
    setBusy(true)
    const result = await send("POST", `/bookings/${id}/cancel`, {})
    setBusy(false)
    if (result.error) setError(result.error.message)
    else router.refresh()
  }

  if (!asking) return <Button variant="secondary" onClick={() => setAsking(true)}>Cancel booking</Button>
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {error && <Banner tone="danger" compact title={error} />}
      <p>Cancel this booking? This cannot be undone.</p>
      <Button variant="danger" loading={busy} onClick={cancel}>Yes, cancel it</Button>
      <Button variant="secondary" onClick={() => setAsking(false)}>Keep it</Button>
    </div>
  )
}

export function ReviewForm({ id }: { id: string }) {
  const router = useRouter()
  const [error, setError] = useState<string>()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const result = await send("POST", `/bookings/${id}/review`, { rating: Number(form.get("rating")), body: String(form.get("body")) })
    if (result.error) setError(result.error.message)
    else router.refresh()
  }
  return (
    <form method="post" className="ti-panel" onSubmit={submit} style={{ display: "grid", gap: 12 }}>
      <h3>How was the trip?</h3>
      {error && <Banner tone="danger" compact title={error} />}
      <Field label="Rating" name="rating" as="select" required defaultValue="">
        <option value="" disabled>Choose</option>
        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} of 5</option>)}
      </Field>
      <Field label="Your review" name="body" as="textarea" required minLength={3} maxLength={2000} />
      <Button type="submit">Publish review</Button>
    </form>
  )
}
