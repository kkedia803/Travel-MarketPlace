import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { BasicsForm } from "@/components/client/operator-forms"
import { getPlaces } from "@/lib/services/catalog"
import { myOperator } from "@/lib/services/operator"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { CATEGORIES } from "@/lib/validation"

export const metadata: Metadata = { title: "New trip", robots: { index: false } }

export default async function NewTripPage() {
  if ((await currentAccount())?.role === "admin") redirect("/admin")
  if (!(await currentAccount())) redirect("/sign-in?next=/operator/trips/new")
  const db = await createClient()
  if (!(await myOperator(db))) redirect("/operator")
  const { destinations } = await getPlaces(db)
  return (
    <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48, maxWidth: 760, display: "grid", gap: 16 }}>
      <h1>New trip</h1>
      <p className="ti-muted">Save the basics first. Then add the plan, dates and inclusions.</p>
      <BasicsForm destinations={destinations} categories={CATEGORIES} />
    </div>
  )
}
