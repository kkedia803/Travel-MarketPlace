import type { Metadata } from "next"
import type { ReactNode } from "react"
import "./globals.css"

export const metadata: Metadata = {
  title: { default: "TracoIt", template: "%s | TracoIt" },
  description: "Find and compare group and backpacking trips.",
  icons: { icon: "/favicon.png" },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  )
}
