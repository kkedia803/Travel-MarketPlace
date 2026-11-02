"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent, type ReactNode } from "react"
import { send, type ApiError } from "@/components/client/api"
import { Button } from "@/components/client/button"
import { Banner, Check, Field } from "@/components/ui"

function useSubmit() {
  const [error, setError] = useState<ApiError>()
  const [saved, setSaved] = useState<string>()
  const [busy, setBusy] = useState(false)
  async function run<T>(call: () => ReturnType<typeof send<T>>, message?: string) {
    setBusy(true)
    setError(undefined)
    setSaved(undefined)
    const result = await call()
    setBusy(false)
    if (result.error) setError(result.error)
    else setSaved(message)
    return result
  }
  const status: ReactNode = (
    <>
      {error && (
        <Banner tone="danger" compact title={error.message}>
          {error.fields && Object.entries(error.fields).map(([k, v]) => `${k}: ${v}`).join(". ")}
        </Banner>
      )}
      {saved && <Banner tone="success" compact title={saved} />}
    </>
  )
  return { run, busy, status, errors: error?.fields ?? {} }
}

const values = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  const form = new FormData(event.currentTarget)
  return { form, text: (key: string) => String(form.get(key) ?? "").trim(), number: (key: string) => Number(form.get(key)) }
}
const grid = { display: "grid", gap: 12 } as const

export function ApplyForm() {
  const router = useRouter()
  const { run, busy, status, errors } = useSubmit()
  return (
    <form method="post" className="ti-panel" style={grid} onSubmit={async (event) => {
      const { form, text } = values(event)
      const result = await run(() => send("POST", "/operator", {
        name: text("name"), about: text("about"), phone: text("phone"), email: text("email"), acceptTerms: form.get("terms") === "on",
      }))
      if (!result.error) router.refresh()
    }}>
      <h2>Apply to list trips</h2>
      {status}
      <Field label="Business name" name="name" required minLength={2} error={errors.name} />
      <Field label="About your trips" name="about" as="textarea" maxLength={2000} />
      <Field label="Business phone (WhatsApp)" name="phone" type="tel" required error={errors.phone} />
      <Field label="Business email" name="email" type="email" required error={errors.email} />
      <Check name="terms" required label={<>I accept the <Link href="/terms/partners" target="_blank">partner terms</Link> (draft, opens in a new tab).</>} />
      <Button type="submit" loading={busy}>Send application</Button>
    </form>
  )
}

export function OperatorProfile({ about, phone, email }: { about: string; phone: string; email: string }) {
  const { run, busy, status, errors } = useSubmit()
  return (
    <form method="post" className="ti-panel" style={grid} onSubmit={(event) => {
      const { text } = values(event)
      void run(() => send("PATCH", "/operator", { about: text("about"), phone: text("phone"), email: text("email") }), "Saved.")
    }}>
      <h2>Operator profile</h2>
      {status}
      <Field label="About your trips" name="about" as="textarea" defaultValue={about} />
      <Field label="Business phone" name="phone" type="tel" defaultValue={phone} required error={errors.phone} />
      <Field label="Business email" name="email" type="email" defaultValue={email} required error={errors.email} />
      <Button type="submit" loading={busy}>Save profile</Button>
    </form>
  )
}

export type Basics = {
  destinationId: number; title: string; description: string; category: string; effort: string
  durationDays: number; durationNights: number; groupSizeMax: number | null; cancellationPolicy: string
}

export function BasicsForm({ tripId, initial, destinations, categories }:
  { tripId?: string; initial?: Basics; destinations: { id: number; name: string }[]; categories: readonly string[] }) {
  const router = useRouter()
  const { run, busy, status, errors } = useSubmit()
  return (
    <form method="post" className="ti-panel" style={grid} onSubmit={async (event) => {
      const { text, number } = values(event)
      const payload = {
        destinationId: number("destinationId"), title: text("title"), description: text("description"), category: text("category"),
        effort: text("effort"), durationDays: number("durationDays"), durationNights: number("durationNights"),
        groupSizeMax: text("groupSizeMax") ? number("groupSizeMax") : null, cancellationPolicy: text("cancellationPolicy"),
      }
      const result = await run<{ id: string }>(
        () => (tripId ? send("PATCH", `/operator/trips/${tripId}`, payload) : send("POST", "/operator/trips", payload)),
        "Draft saved.",
      )
      if (!result.error) {
        if (!tripId) router.push(`/operator/trips/${result.data.id}`)
        router.refresh()
      }
    }}>
      <h2>1. Basics</h2>
      {status}
      <Field label="Trip name" name="title" required minLength={5} maxLength={120} defaultValue={initial?.title} error={errors.title} />
      <Field label="Destination" name="destinationId" as="select" required defaultValue={initial?.destinationId ?? ""}>
        <option value="" disabled>Choose</option>
        {destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </Field>
      <Field label="Description" name="description" as="textarea" required minLength={20} defaultValue={initial?.description} error={errors.description} />
      <Field label="Kind of trip" name="category" as="select" defaultValue={initial?.category ?? "weekend"}>
        {categories.map((c) => <option key={c} value={c}>{c}</option>)}
      </Field>
      <Field label="Effort" name="effort" as="select" defaultValue={initial?.effort ?? "easy"}>
        <option value="easy">easy</option><option value="moderate">moderate</option><option value="hard">hard</option>
      </Field>
      <Field label="Days" name="durationDays" type="number" required min={1} max={60} defaultValue={initial?.durationDays} />
      <Field label="Nights" name="durationNights" type="number" required min={0} max={60} defaultValue={initial?.durationNights} />
      <Field label="Largest group (optional)" name="groupSizeMax" type="number" min={1} max={200} defaultValue={initial?.groupSizeMax ?? ""} />
      <Field label="Cancellation and refund rules" name="cancellationPolicy" as="textarea" required minLength={10}
        defaultValue={initial?.cancellationPolicy} error={errors.cancellationPolicy} />
      <Button type="submit" loading={busy}>{tripId ? "Save basics" : "Save and continue"}</Button>
    </form>
  )
}

type Day = { title: string; description: string }
type Photo = { url: string; alt: string }

export function PlanForm({ tripId, days, images }: { tripId: string; days: Day[]; images: Photo[] }) {
  const router = useRouter()
  const { run, busy, status } = useSubmit()
  const [plan, setPlan] = useState<Day[]>(days.length ? days : [{ title: "", description: "" }])
  const [photos, setPhotos] = useState<Photo[]>(images)
  const [uploadError, setUploadError] = useState<string>()

  async function upload(file: File) {
    setUploadError(undefined)
    if (file.size > 5 * 1024 * 1024) return setUploadError("Photos must be under 5 MB.")
    const signed = await send<{ url: string; fields: Record<string, string | number> }>("POST", "/uploads/sign", { purpose: "trip-photo" })
    if (signed.error) return setUploadError(signed.error.message)
    const form = new FormData()
    for (const [key, value] of Object.entries(signed.data.fields)) form.append(key, String(value))
    form.append("file", file)
    const response = await fetch(signed.data.url, { method: "POST", body: form }).catch(() => null)
    const json = response?.ok ? await response.json() : null
    if (!json?.secure_url) return setUploadError("The photo could not be uploaded.")
    setPhotos((current) => [...current, { url: json.secure_url, alt: "" }])
  }

  const change = (index: number, key: keyof Day, value: string) =>
    setPlan((current) => current.map((day, i) => (i === index ? { ...day, [key]: value } : day)))

  return (
    <form method="post" className="ti-panel" style={grid} onSubmit={async (event) => {
      event.preventDefault()
      const result = await run(() => send("PATCH", `/operator/trips/${tripId}`, {
        days: plan.map((d) => ({ title: d.title, description: d.description || undefined })),
        images: photos.map((p) => ({ url: p.url, alt: p.alt || undefined })),
      }), "Draft saved.")
      if (!result.error) router.refresh()
    }}>
      <h2>2. Day-by-day plan and photos</h2>
      {status}
      {plan.map((day, i) => (
        <fieldset key={i} style={grid}>
          <legend><b>Day {i + 1}</b></legend>
          <Field label="Title" value={day.title} required minLength={2} onChange={(e) => change(i, "title", e.target.value)} />
          <Field label="What happens" as="textarea" value={day.description} onChange={(e) => change(i, "description", e.target.value)} />
          {plan.length > 1 && <Button size="sm" variant="ghost" onClick={() => setPlan(plan.filter((_, x) => x !== i))}>Remove day {i + 1}</Button>}
        </fieldset>
      ))}
      <Button variant="secondary" size="sm" icon="plus" onClick={() => setPlan([...plan, { title: "", description: "" }])}>Add a day</Button>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {photos.map((photo, i) => (
          <figure key={photo.url} style={{ width: 150 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- operator preview of an uploaded file */}
            <img src={photo.url} alt={`Photo ${i + 1}`} style={{ width: 150, height: 100, objectFit: "cover", borderRadius: 10 }} />
            <Button size="sm" variant="ghost" onClick={() => setPhotos(photos.filter((_, x) => x !== i))}>Remove photo {i + 1}</Button>
          </figure>
        ))}
      </div>
      <Field label="Add a photo (your own, JPG, PNG or WebP, under 5 MB)" type="file" accept="image/jpeg,image/png,image/webp"
        onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = "" }} error={uploadError} />
      <Button type="submit" loading={busy}>Save plan and photos</Button>
    </form>
  )
}

type Departure = { id: string; startDate: string; city: string; price: number; discount: number; capacity: number; taken: number; status: string; pickup: string }

export function Departures({ tripId, departures, cities }: { tripId: string; departures: Departure[]; cities: { id: number; name: string }[] }) {
  const router = useRouter()
  const { run, busy, status, errors } = useSubmit()
  return (
    <section className="ti-panel" style={grid}>
      <h2>3. Dates and price</h2>
      {status}
      {departures.map((d) => (
        <form method="post" key={d.id} style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "end" }} aria-label={`Departure ${d.startDate}`}
          onSubmit={async (event) => {
            const { text, number } = values(event)
            const result = await run(() => send("PATCH", `/operator/departures/${d.id}`, {
              price: number("price"), discountPercent: number("discount"), capacity: number("capacity"), status: text("status"),
            }), "Departure updated.")
            if (!result.error) router.refresh()
          }}>
          <p style={{ minWidth: 180 }}><b>{d.startDate}</b> from {d.city}<br />{d.taken} of {d.capacity} seats taken</p>
          <Field label="Price" name="price" type="number" min={1} defaultValue={d.price} />
          <Field label="Discount %" name="discount" type="number" min={0} max={90} defaultValue={d.discount} />
          <Field label="Seats" name="capacity" type="number" min={1} max={200} defaultValue={d.capacity} />
          <Field label="Status" name="status" as="select" defaultValue={d.status}>
            <option value="open">open</option><option value="closed">closed</option><option value="cancelled">cancelled</option>
          </Field>
          <Button size="sm" type="submit" variant="secondary">Update</Button>
        </form>
      ))}
      <form method="post" style={grid} aria-label="Add a departure" onSubmit={async (event) => {
        const element = event.currentTarget
        const { text, number } = values(event)
        const result = await run(() => send("POST", `/operator/trips/${tripId}/departures`, {
          cityId: number("cityId"), startDate: text("startDate"), price: number("price"), discountPercent: number("discount"),
          capacity: number("capacity"), pickupPoint: text("pickup"),
        }), "Departure added.")
        if (!result.error) {
          element.reset()
          router.refresh()
        }
      }}>
        <h3>Add a departure</h3>
        <Field label="Date" name="startDate" type="date" required error={errors.startDate} />
        <Field label="Leaving from" name="cityId" as="select" required>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Field>
        <Field label="Pickup point" name="pickup" required minLength={2} />
        <Field label="Price per person (₹)" name="price" type="number" min={1} required error={errors.price} />
        <Field label="Discount %" name="discount" type="number" min={0} max={90} defaultValue={0} />
        <Field label="Seats" name="capacity" type="number" min={1} max={200} required />
        <Button type="submit" loading={busy} variant="dark">Add departure</Button>
      </form>
    </section>
  )
}

export function InclusionsForm({ tripId, kinds, inclusions, rooms }: {
  tripId: string; kinds: { kind: string; label: string }[]
  inclusions: { kind: string; included: boolean; detail: string }[]; rooms: { name: string; extraPrice: number }[]
}) {
  const router = useRouter()
  const { run, busy, status } = useSubmit()
  // A stable key per row, so removing one never moves another row's typed values onto it.
  const [extra, setExtra] = useState(() => rooms.map((room, i) => ({ ...room, key: `saved-${i}` })))
  return (
    <form method="post" className="ti-panel" style={grid} onSubmit={async (event) => {
      const { form, text, number } = values(event)
      const result = await run(() => send("PATCH", `/operator/trips/${tripId}`, {
        inclusions: kinds.map(({ kind }) => ({ kind, included: form.get(`in-${kind}`) === "on", detail: text(`detail-${kind}`) || undefined })),
        rooms: extra.map((_, i) => ({ name: text(`room-${i}`), extraPrice: number(`extra-${i}`) })),
      }), "Draft saved.")
      if (!result.error) router.refresh()
    }}>
      <h2>4. Inclusions and rooms</h2>
      {status}
      <p className="ti-muted">Ticked items are in the price. Unticked items are shown as paid extra.</p>
      {kinds.map(({ kind, label }) => {
        const current = inclusions.find((i) => i.kind === kind)
        return (
          <div key={kind} style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "end" }}>
            <Check name={`in-${kind}`} label={label} defaultChecked={current?.included ?? false} />
            <Field label={`${label} details`} name={`detail-${kind}`} defaultValue={current?.detail ?? ""} maxLength={200} />
          </div>
        )
      })}
      <h3>Room upgrades (optional)</h3>
      {extra.map((room, i) => (
        <div key={room.key} style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "end" }}>
          <Field label="Room name" name={`room-${i}`} defaultValue={room.name} required minLength={2} />
          <Field label="Extra per person (₹)" name={`extra-${i}`} type="number" min={0} defaultValue={room.extraPrice} required />
          <Button size="sm" variant="ghost" onClick={() => setExtra(extra.filter((_, x) => x !== i))}>Remove</Button>
        </div>
      ))}
      <Button size="sm" variant="secondary" icon="plus" onClick={() => setExtra([...extra, { name: "", extraPrice: 0, key: crypto.randomUUID() }])}>Add a room option</Button>
      <Button type="submit" loading={busy}>Save inclusions</Button>
    </form>
  )
}

type Revisable = Pick<Basics, "title" | "description" | "category" | "effort" | "cancellationPolicy">

export function RevisionForm({ tripId, live, pending, categories }:
  { tripId: string; live: Revisable; pending: Partial<Revisable>; categories: readonly string[] }) {
  // Start from what is already waiting, so a second change does not discard the first.
  const initial = { ...live, ...pending }
  const router = useRouter()
  const { run, busy, status } = useSubmit()
  return (
    <form method="post" className="ti-panel" style={grid} onSubmit={async (event) => {
      const { text } = values(event)
      const changes = Object.fromEntries(
        (Object.keys(live) as (keyof Revisable)[]).filter((k) => text(k) !== live[k]).map((k) => [k, text(k)]),
      )
      const result = await run(() => send("POST", `/operator/trips/${tripId}/revision`, changes), "Sent for review. The current version stays live.")
      if (!result.error) router.refresh()
    }}>
      <h2>Change the listing</h2>
      {status}
      <Field label="Trip name" name="title" defaultValue={initial.title} required minLength={5} />
      <Field label="Description" name="description" as="textarea" defaultValue={initial.description} required minLength={20} />
      <Field label="Kind of trip" name="category" as="select" defaultValue={initial.category}>
        {categories.map((c) => <option key={c} value={c}>{c}</option>)}
      </Field>
      <Field label="Effort" name="effort" as="select" defaultValue={initial.effort}>
        <option value="easy">easy</option><option value="moderate">moderate</option><option value="hard">hard</option>
      </Field>
      <Field label="Cancellation and refund rules" name="cancellationPolicy" as="textarea" defaultValue={initial.cancellationPolicy} required minLength={10} />
      <Button type="submit" loading={busy}>Send changes for review</Button>
    </form>
  )
}
