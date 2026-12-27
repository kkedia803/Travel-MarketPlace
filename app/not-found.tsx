import { ButtonLink, EmptyState } from "@/components/ui"

export default function NotFound() {
  return (
    <div className="ti-wrap" style={{ paddingBlock: 64 }}>
      <EmptyState title="Page not found" text="It may have moved, or the trip is no longer listed." action={<ButtonLink href="/trips">Find trips</ButtonLink>} />
    </div>
  )
}
