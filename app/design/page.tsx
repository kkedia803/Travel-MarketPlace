import { notFound } from "next/navigation"
import { TripCard, TripGrid, InclusionList, Itinerary } from "@/components/trip"
import { Banner, Button, Check, Chip, EmptyState, Field, SkeletonGrid, Tag } from "@/components/ui"
import { PageBand, SectionHead } from "@/components/site"

export const dynamic = "force-dynamic"
export const metadata = { title: "Component preview", robots: { index: false } }

/** A living reference for the components. Off unless DESIGN_PREVIEW=1. */
export default function DesignPreview() {
  if (process.env.DESIGN_PREVIEW !== "1") notFound()
  const trip = {
    slug: "sample", title: "Manali & Solang Weekender", operator: "Sample operator", image: "/placeholder/manali1.jpg",
    date: "2027-01-08", city: "Delhi NCR", days: 4, nights: 3, price: 6000, finalPrice: 5400, discountPercent: 10,
    dateCount: 3, inclusions: ["stay", "meals", "transport"],
  }
  return (
    <>
      <PageBand title="Components" sub="Sample data" />
      <div className="ti-wrap" style={{ display: "grid", gap: 32, paddingTop: 32, paddingBottom: 48 }}>
        <SectionHead title="Buttons and chips" />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {(["primary", "secondary", "dark", "sun", "ghost", "danger"] as const).map((variant) => (
            <Button key={variant} variant={variant}>{variant}</Button>
          ))}
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
          <Chip href="#" selected>Selected</Chip>
          <Chip href="#">Chip</Chip>
          <Tag tone="info">No reviews yet</Tag>
          <Tag tone="leaf">Open</Tag>
          <Tag tone="warn">Requested</Tag>
          <Tag tone="danger">Declined</Tag>
        </div>
        <SectionHead title="Forms" />
        <div style={{ display: "grid", gap: 12, maxWidth: 420 }}>
          <Field label="Full name" placeholder="Your name" hint="As on your ID." />
          <Field label="Phone" error="Enter a valid phone number" defaultValue="abc" />
          <Field label="City" as="select"><option>Delhi NCR</option></Field>
          <Field label="About" as="textarea" />
          <Check label="I accept the terms." />
        </div>
        <SectionHead title="Trip card" />
        <TripGrid><TripCard trip={trip} /></TripGrid>
        <Banner tone="warn" title="Request sent">Your seats are not confirmed yet.</Banner>
        <Itinerary days={[{ day_number: 1, title: "Leave Delhi", description: "Overnight bus." }]} />
        <InclusionList items={[{ kind: "stay", included: true, detail: "Quad sharing" }, { kind: "meals", included: false, detail: null }]} />
        <EmptyState title="No trips yet" text="Try a different month or city." />
        <SkeletonGrid count={4} />
      </div>
    </>
  )
}
