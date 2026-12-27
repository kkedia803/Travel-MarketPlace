"use client"

import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { send } from "@/components/client/api"
import { useReady } from "@/components/client/button"
import { Icon } from "@/components/icon"

export function SaveButton({ tripId, initiallySaved, signedIn }: { tripId: string; initiallySaved: boolean; signedIn: boolean }) {
  const [saved, setSaved] = useState(initiallySaved)
  const router = useRouter()
  const ready = useReady()
  const path = usePathname()

  async function toggle() {
    if (!signedIn) return router.push(`/sign-in?next=${encodeURIComponent(path)}`)
    const next = !saved
    setSaved(next)
    const result = await send(next ? "PUT" : "DELETE", `/wishlist/${tripId}`)
    if (result.error) setSaved(!next)
    else router.refresh()
  }

  return (
    <button type="button" className={`ti-heart${saved ? " is-on" : ""}`} onClick={toggle} disabled={!ready} aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save trip"}>
      <Icon name="heart" size={17} filled={saved} stroke={2.2} />
    </button>
  )
}
