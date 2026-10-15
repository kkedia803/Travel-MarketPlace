"use client"

import { Button, EmptyState } from "@/components/ui"

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="ti-wrap" style={{ paddingBlock: 64 }}>
      <EmptyState error title="Something went wrong" text="This is on our side. Try again in a moment." action={<Button variant="dark" onClick={reset}>Try again</Button>} />
    </div>
  )
}
