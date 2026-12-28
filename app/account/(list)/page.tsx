import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { ProfileForm, SignOutButton } from "@/components/client/account-forms"
import { ButtonLink } from "@/components/ui"
import { currentAccount } from "@/lib/session"

export const metadata: Metadata = { title: "Your account", robots: { index: false } }

export default async function AccountPage() {
  const account = await currentAccount()
  if (!account) redirect("/sign-in?next=/account")
  return (
    <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48, display: "grid", gap: 16, maxWidth: 560 }}>
      <h1>Your account</h1>
      <ProfileForm fullName={account.fullName ?? ""} phone={account.phone ?? ""} email={account.email} />
      {account.role === "operator" && <ButtonLink href="/operator" variant="dark">Operator dashboard</ButtonLink>}
      {account.role === "admin" && <ButtonLink href="/admin" variant="dark">Admin</ButtonLink>}
      <SignOutButton />
    </div>
  )
}
