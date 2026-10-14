import type { ReactNode } from "react"

export function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="ti-wrap" style={{ paddingBlock: 40, maxWidth: 560 }}>{children}</div>
}
