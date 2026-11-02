"use client"

import Link from "next/link"
import { useState, type FormEvent } from "react"
import { Button } from "@/components/client/button"
import { Banner, Check, Field } from "@/components/ui"
import { safeNext } from "@/lib/redirects"
import { browserClient } from "@/lib/supabase/browser"

export function AuthForm({ mode, next }: { mode: "sign-in" | "register"; next?: string }) {
  const register = mode === "register"
  const target = safeNext(next)
  const [error, setError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [busy, setBusy] = useState(false)
  const callback = () => `${location.origin}/auth/callback?next=${encodeURIComponent(target)}`

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(undefined)
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const email = String(form.get("email"))
    const password = String(form.get("password"))
    const auth = browserClient().auth
    const result = register
      ? await auth.signUp({ email, password, options: { emailRedirectTo: callback(), data: { full_name: String(form.get("name")) } } })
      : await auth.signInWithPassword({ email, password })
    if (result.error) {
      setError(result.error.message)
    } else if (!result.data.session) {
      setNotice("Check your email and open the link to finish creating your account.")
    } else {
      // A full load, so that the server renders the signed-in header.
      location.assign(target)
      return
    }
    setBusy(false)
  }

  async function google() {
    const { error: failed } = await browserClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } })
    if (failed) setError(failed.message)
  }

  if (notice) return <Banner tone="info" title="Almost there">{notice}</Banner>

  return (
    <form method="post" className="ti-auth-form" onSubmit={submit}>
      <h1>{register ? "Create your account" : "Welcome back"}</h1>
      <p className="ti-muted">{register ? "Save trips and send booking requests." : "Sign in to see your saved trips and requests."}</p>
      <Button variant="secondary" size="lg" block onClick={google}>Continue with Google</Button>
      <p className="ti-or">or use email</p>
      {error && <Banner tone="danger" compact title={error} />}
      {register && <Field label="Full name" name="name" autoComplete="name" required minLength={2} />}
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Password" name="password" type="password" required minLength={register ? 8 : 1}
        autoComplete={register ? "new-password" : "current-password"} hint={register ? "At least 8 characters" : undefined} />
      {register ? (
        <Check required label={<>I accept the <Link href="/terms" target="_blank">terms</Link> and <Link href="/privacy" target="_blank">privacy policy</Link> (drafts, open in a new tab).</>} />
      ) : (
        <Link href="/forgot-password" className="ti-forgot">Forgot password?</Link>
      )}
      <Button type="submit" size="lg" block loading={busy}>{register ? "Create account" : "Sign in"}</Button>
      <p className="ti-muted">
        {register ? "Already have an account? " : "New here? "}
        <Link href={`${register ? "/sign-in" : "/register"}?next=${encodeURIComponent(target)}`}>
          {register ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  )
}
