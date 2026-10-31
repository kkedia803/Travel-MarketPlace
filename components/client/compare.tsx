"use client"

import Link from "next/link"
import { useSyncExternalStore } from "react"
import { useReady } from "@/components/client/button"

const KEY = "tracoit:compare"
const listeners = new Set<() => void>()
const read = () => (typeof window === "undefined" ? "" : (sessionStorage.getItem(KEY) ?? ""))
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function useCompare() {
  const value = useSyncExternalStore(subscribe, read, () => "")
  const slugs = value ? value.split(",") : []
  const toggle = (slug: string) => {
    const next = slugs.includes(slug) ? slugs.filter((s) => s !== slug) : [...slugs, slug].slice(-3)
    sessionStorage.setItem(KEY, next.join(","))
    for (const listener of listeners) listener()
  }
  return { slugs, toggle }
}

export function CompareCheck({ slug, title }: { slug: string; title: string }) {
  const { slugs, toggle } = useCompare()
  const ready = useReady()
  return (
    <label className="ti-check">
      <input type="checkbox" disabled={!ready} checked={slugs.includes(slug)} onChange={() => toggle(slug)} aria-label={`Compare ${title}`} />
      <span className="ti-box">✓</span>
      <span className="ti-check-text"><span>Compare</span></span>
    </label>
  )
}

export function CompareTray() {
  const { slugs } = useCompare()
  if (!slugs.length) return null
  return (
    <div className="ti-tray" role="region" aria-label="Compare tray" style={{ position: "sticky", bottom: 0, zIndex: 10 }}>
      <b>{slugs.length} of 3 selected</b>
      <span style={{ flex: 1 }} />
      {slugs.length < 2 ? <span>Pick one more to compare</span> : (
        <Link className="ti-btn ti-btn--sun ti-btn--sm" href={`/compare?trips=${slugs.join(",")}`}>Compare trips</Link>
      )}
    </div>
  )
}
