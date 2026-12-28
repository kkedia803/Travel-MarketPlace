import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { Icon, type IconName } from "@/components/icon"

export function Logo({ inverse }: { inverse?: boolean }) {
  return <Link href="/" className={`ti-logo${inverse ? " ti-logo--inv" : ""}`}><i />TracoIt</Link>
}

const CATEGORY_LINKS: [string, string, IconName | null][] = [
  ["All trips", "", "grid"], ["Weekend", "weekend", "calendar"], ["Mountains", "mountains", "peak"], ["Treks", "treks", "compass"],
  ["Desert", "desert", null], ["Beaches", "beaches", null], ["Pilgrimage", "pilgrimage", null], ["International", "international", null],
]

function SearchBar({ compact }: { compact?: boolean }) {
  return (
    <form action="/trips" method="get" role="search" className={`ti-search${compact ? " ti-search--compact" : ""}`}>
      <input name="q" aria-label="Search trips by place" placeholder="Search trips by place" />
      <button type="submit" aria-label="Search"><Icon name="search" size={21} stroke={2.6} /></button>
    </form>
  )
}

export type Role = "traveller" | "operator" | "admin" | null

const STAFF_LINKS: Record<"operator" | "admin", [string, string, IconName][]> = {
  operator: [["/operator", "Dashboard", "home"], ["/operator/trips/new", "New trip", "plus"], ["/account", "Account", "user"]],
  admin: [["/admin", "Dashboard", "home"], ["/account", "Account", "user"]],
}

export function Header({ accountName, role }: { accountName: string | null; role: Role }) {
  const account = (href: string, icon: IconName, label: string) => (
    <Link href={href} className="ti-hact"><Icon name={icon} size={22} /><span>{label}</span></Link>
  )
  if (role === "operator" || role === "admin") {
    return (
      <header className="ti-hd">
        <a href="#content" className="ti-skip">Skip to content</a>
        <div className="ti-wrap" style={{ display: "flex", alignItems: "center", gap: 16, minHeight: 68, flexWrap: "wrap" }}>
          <Link href={STAFF_LINKS[role][0]![0]} className="ti-logo"><i />TracoIt</Link>
          <span className="ti-tag ti-tag--info">{role === "admin" ? "Admin" : "Operator"}</span>
          <nav aria-label="Workspace" style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
            {STAFF_LINKS[role].map(([href, label, icon]) => (
              <Link key={href} href={href} className="ti-hact"><Icon name={icon} size={22} /><span>{label}</span></Link>
            ))}
          </nav>
        </div>
      </header>
    )
  }
  return (
    <header className="ti-hd">
      <a href="#content" className="ti-skip">Skip to content</a>
      <div className="ti-hd-desk">
        <div className="ti-wrap ti-hd-row">
          <Logo />
          <SearchBar />
          {account("/saved", "heart", "Saved")}
          {account("/bookings", "ticket", "My trips")}
          {accountName ? account("/account", "user", accountName) : account("/sign-in", "user", "Sign in")}
        </div>
        <div className="ti-wrap">
          <nav className="ti-cats" aria-label="Categories">
            {CATEGORY_LINKS.map(([label, category, icon]) => (
              <Link key={label} href={category ? `/trips?category=${category}` : "/trips"}>
                {icon && <Icon name={icon} size={16} />}{label}
              </Link>
            ))}
            <Link href="/trips?maxPrice=5000" className="ti-under">Under ₹5,000</Link>
            <span style={{ flex: 1 }} />
            <Link href="/operator" className="ti-list">List your trips <Icon name="arrow" size={15} stroke={2.4} /></Link>
          </nav>
        </div>
      </div>
      <div className="ti-hd-mob">
        <div className="ti-hd-mrow">
          <Logo />
          <span style={{ flex: 1 }} />
          <Link href="/saved" className="ti-micon" aria-label="Saved trips"><Icon name="heart" size={23} /></Link>
          <Link href={accountName ? "/account" : "/sign-in"} className="ti-micon" aria-label="Account"><Icon name="user" size={23} /></Link>
        </div>
        <SearchBar compact />
      </div>
    </header>
  )
}

export function BottomNav({ role }: { role: Role }) {
  // Operators and admins use the header, which fits on a phone.
  if (role === "operator" || role === "admin") return null
  const items: [string, string, IconName][] = [
    ["/", "Home", "home"], ["/trips", "Search", "search"], ["/saved", "Saved", "heart"], ["/bookings", "My trips", "ticket"], ["/account", "Account", "user"],
  ]
  return (
    <div className="ti-bnav-fixed">
      <nav className="ti-bnav" aria-label="Main">
        {items.map(([href, label, icon]) => <Link key={href} href={href}><Icon name={icon} size={21} />{label}</Link>)}
      </nav>
    </div>
  )
}

export function Footer({ role }: { role: Role }) {
  const column = (title: string, links: [string, string][]) => (
    <div>
      <h2 style={{ fontSize: 15, marginBottom: 10, color: "var(--on-night)" }}>{title}</h2>
      {links.map(([label, href]) => <Link key={label} href={href} prefetch={false}>{label}</Link>)}
    </div>
  )
  if (role === "operator" || role === "admin") {
    return (
      <footer className="ti-foot">
        <div className="ti-wrap" style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
          <Link prefetch={false} href="/terms">Terms</Link><Link prefetch={false} href="/privacy">Privacy</Link><Link prefetch={false} href="/terms/partners">Partner terms</Link><Link prefetch={false} href="/contact">Contact us</Link>
        </div>
      </footer>
    )
  }
  return (
    <footer className="ti-foot">
      <div className="ti-wrap">
        <div>
          <Logo inverse />
          <p>Group and backpacking trips from independent operators, in one place.</p>
          <p>Bookings are requests until the operator accepts.</p>
        </div>
        {column("Trips", [["Weekend trips", "/trips?category=weekend"], ["Treks", "/trips?category=treks"], ["Under ₹5,000", "/trips?maxPrice=5000"]])}
        {column("Company", [["About", "/about"], ["How booking works", "/about#booking"], ["Contact us", "/contact"]])}
        {column("Policies", [["Terms", "/terms"], ["Privacy", "/privacy"], ["Cancellation", "/cancellation"], ["Photo credits", "/credits"]])}
        {column("Operators", [["List your trips", "/operator"], ["Partner terms", "/terms/partners"]])}
      </div>
    </footer>
  )
}

export function PageBand({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="ti-band">
      <Image src="/placeholder/range.webp" alt="" width={1440} height={640} sizes="100vw" quality={60} preload />
      <div className="ti-wrap">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
    </div>
  )
}

export function SectionHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="ti-shead">
      <div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
      <div className="ti-shead-r">{action}</div>
    </div>
  )
}
