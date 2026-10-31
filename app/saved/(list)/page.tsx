import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { SaveButton } from "@/components/client/save-button"
import { PageBand } from "@/components/site"
import { ButtonLink, EmptyState } from "@/components/ui"
import { myWishlist } from "@/lib/services/traveller"
import { currentAccount } from "@/lib/session"
import { createClient } from "@/lib/supabase/server"
import { keepStaffOnDashboard } from "@/lib/view/guard"

export const metadata: Metadata = { title: "Saved trips", robots: { index: false } }

export default async function SavedPage() {
  await keepStaffOnDashboard()
  if (!(await currentAccount())) redirect("/sign-in?next=/saved")
  const saved = await myWishlist(await createClient())
  return (
    <>
      <PageBand title="Saved trips" />
      <div className="ti-wrap" style={{ paddingTop: 24, paddingBottom: 48 }}>
        {saved.length === 0 ? (
          <EmptyState title="Nothing saved yet" text="Tap the heart on a trip to keep it here." action={<ButtonLink href="/trips">Find trips</ButtonLink>} />
        ) : (
          <ul style={{ display: "grid", gap: 12 }}>
            {saved.map((item) => (
              <li key={item.trip_id} className="ti-panel" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative", minHeight: 64 }}>
                {item.trip ? <Link href={`/trips/${item.trip.slug}`}><b>{item.trip.title}</b></Link> : <span className="ti-muted">This trip is no longer available.</span>}
                <SaveButton tripId={item.trip_id} initiallySaved signedIn />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
