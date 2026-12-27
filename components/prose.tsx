import type { ReactNode } from "react"
import { Banner } from "@/components/ui"

export function Prose({ title, draft, children }: { title: string; draft?: boolean; children: ReactNode }) {
  return (
    <article className="ti-wrap" style={{ paddingBlock: 32, maxWidth: 760, display: "grid", gap: 12 }}>
      <h1>{title}</h1>
      {draft && <Banner tone="warn" compact title="Draft. This page still needs legal review before launch." />}
      {children}
    </article>
  )
}
