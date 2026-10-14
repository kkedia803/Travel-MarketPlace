import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AuthLayout } from "@/components/auth-layout"
import { AuthForm } from "@/components/client/auth-form"
import { safeNext } from "@/lib/redirects"
import { currentAccount } from "@/lib/session"

export const metadata: Metadata = { title: "Sign in", robots: { index: false } }

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  if (await currentAccount()) redirect(safeNext(next))
  return (
    <AuthLayout>
      <AuthForm mode="sign-in" next={next} />
    </AuthLayout>
  )
}
