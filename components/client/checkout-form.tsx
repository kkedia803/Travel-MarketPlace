"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { send } from "@/components/client/api"
import { Button } from "@/components/client/button"
import { Banner, Check, Field } from "@/components/ui"

type Props = { departureId: string; roomId: string | null; seats: number; total: number; date: string; name: string; phone: string }

export function CheckoutForm({ departureId, roomId, seats, total, date, name, phone }: Props) {
  const router = useRouter()
  // One key per visit: a double click or retry cannot create a second booking.
  const [requestKey] = useState(() => crypto.randomUUID())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage(undefined)
    setErrors({})
    const form = new FormData(event.currentTarget)
    const text = (key: string) => String(form.get(key) ?? "")
    const result = await send<{ id: string }>("POST", "/bookings", {
      departureId, roomId, requestKey, expectedTotal: total, expectedDate: date, phone: text("phone"),
      travellers: Array.from({ length: seats }, (_, i) => ({
        fullName: text(`name-${i}`), age: Number(text(`age-${i}`)), emergencyName: text(`ename-${i}`),
        emergencyPhone: text(`ephone-${i}`), consent: form.get("consent") === "on",
      })),
    })
    if (result.error) {
      setMessage(result.error.message)
      setErrors(result.error.fields ?? {})
      setBusy(false)
      if (result.error.code === "price_changed") router.refresh()
      return
    }
    router.push(`/bookings/${result.data.id}`)
    router.refresh()
  }

  return (
    <form method="post" onSubmit={submit} style={{ display: "grid", gap: 16 }}>
      {message && <Banner tone="danger" compact title={message} />}
      {Array.from({ length: seats }, (_, i) => (
        <fieldset key={i} className="ti-panel" style={{ display: "grid", gap: 12 }}>
          <legend><b>Traveller {i + 1}</b></legend>
          <Field label="Full name" name={`name-${i}`} required minLength={2} defaultValue={i === 0 ? name : ""}
            error={errors[`travellers.${i}.fullName`]} />
          <Field label="Age" name={`age-${i}`} type="number" required min={1} max={100} error={errors[`travellers.${i}.age`]} />
          <Field label="Emergency contact name" name={`ename-${i}`} required minLength={2} error={errors[`travellers.${i}.emergencyName`]} />
          <Field label="Emergency contact phone" name={`ephone-${i}`} type="tel" required error={errors[`travellers.${i}.emergencyPhone`]} />
        </fieldset>
      ))}
      <div className="ti-panel">
        <Field label="Your phone (WhatsApp)" name="phone" type="tel" required defaultValue={phone} error={errors.phone} />
      </div>
      <Check name="consent" required label="Share these details with the operator. Everyone travelling has agreed to this." />
      <Button type="submit" size="lg" block iconRight="arrow" loading={busy}>Send request</Button>
      <p className="ti-note">Your seats are confirmed only when the operator accepts. Requests lapse after 48 hours.</p>
    </form>
  )
}
