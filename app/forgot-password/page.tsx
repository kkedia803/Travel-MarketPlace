import { AuthLayout } from "@/components/auth-layout"
import { ForgotPasswordForm } from "@/components/client/password-forms"

export const metadata = { title: "Reset password" }

export default function ForgotPasswordPage() {
  return <AuthLayout><ForgotPasswordForm /></AuthLayout>
}
