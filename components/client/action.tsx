"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { send } from "@/components/client/api"
import { Button } from "@/components/client/button"
import { Field, type Variant } from "@/components/ui"

type Props = {
  label: string
  path: string
  method?: "POST" | "PATCH" | "DELETE"
  body?: Record<string, unknown>
  variant?: Variant
  /** Ask for a reason first; it is sent under this key. */
  reason?: "reason" | "note"
  confirm?: string
}

/** A button that calls the API and refreshes the page. */
export function Action({ label, path, method = "POST", body, variant = "secondary", reason, confirm }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function run(extra: Record<string, unknown> = {}) {
    setBusy(true)
    setError(undefined)
    const result = await send(method, path, { ...body, ...extra })
    setBusy(false)
    if (result.error) setError(result.error.message)
    else {
      setOpen(false)
      router.refresh()
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(reason ? { [reason]: String(new FormData(event.currentTarget).get("reason")) } : {})
  }

  return (
    <div style={{ display: "grid", gap: 6 }}>
      {!open ? (
        <Button size="sm" variant={variant} loading={busy} onClick={() => (reason || confirm ? setOpen(true) : void run())}>{label}</Button>
      ) : (
        <form method="post" onSubmit={submit} style={{ display: "grid", gap: 6 }}>
          {confirm && <p>{confirm}</p>}
          {reason && <Field label="Reason" name="reason" required maxLength={500} />}
          <Button size="sm" variant={variant} type="submit" loading={busy}>{label}: confirm</Button>
          <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Back</Button>
        </form>
      )}
      {error && <p role="alert" style={{ color: "var(--danger)" }}>{error}</p>}
    </div>
  )
}
