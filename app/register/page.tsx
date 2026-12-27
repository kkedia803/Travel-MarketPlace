import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AuthLayout } from "@/components/auth-layout"
import { AuthForm } from "@/components/client/auth-form"
import { safeNext } from "@/lib/redirects"
import { currentAccount } from "@/lib/session"

export const metadata: Metadata = { title: "Create account", robots: { index: false } }

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  if (await currentAccount()) redirect(safeNext(next))
  return (
    <AuthLayout>
      <AuthForm mode="register" next={next} />
    </AuthLayout>
  )
}
