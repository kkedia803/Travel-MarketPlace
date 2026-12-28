"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

/** A thin bar at the top from the moment a link or search is clicked until the new page shows. */
export function NavigationProgress() {
  const here = `${usePathname()}?${useSearchParams()}`
  // Remember which page the click happened on; the bar is showing while we are still there.
  const [from, setFrom] = useState<string | null>(null)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element).closest?.("a[href]") as HTMLAnchorElement | null
      if (!link || link.target || link.origin !== location.origin) return
      const to = `${link.pathname}?${new URLSearchParams(link.search)}`
      if (to !== here) setFrom(here)
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [here])

  return from === here ? <div className="ti-progress" role="progressbar" aria-label="Loading page" /> : null
}
