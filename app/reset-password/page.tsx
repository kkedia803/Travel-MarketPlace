import { redirect } from "next/navigation"
import { AuthLayout } from "@/components/auth-layout"
import { ResetPasswordForm } from "@/components/client/password-forms"
import { currentAccount } from "@/lib/session"

export const metadata = { title: "New password" }

export default async function ResetPasswordPage() {
  if (!(await currentAccount())) redirect("/forgot-password")
  return <AuthLayout><ResetPasswordForm /></AuthLayout>
}
