import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
import { display, sans } from "@/app/fonts"
import { BottomNav, Footer, Header } from "@/components/site"
import { currentAccount } from "@/lib/session"
import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "TracoIt: group and backpacking trips", template: "%s | TracoIt" },
  description: "Compare group and backpacking trips from independent operators and request your seats.",
  icons: { icon: "/favicon.png" },
}

export const viewport: Viewport = { themeColor: "#15131f" }

export default async function RootLayout({ children }: { children: ReactNode }) {
  const account = await currentAccount()
  return (
    <html lang="en-IN" className={`${display.variable} ${sans.variable}`}>
      <body className="ti-page">
        <Header accountName={account?.firstName ?? null} role={account?.role ?? null} />
        <main id="content">{children}</main>
        <Footer role={account?.role ?? null} />
        <BottomNav role={account?.role ?? null} />
      </body>
    </html>
  )
}
