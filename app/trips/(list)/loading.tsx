import { SkeletonGrid } from "@/components/ui"

export default function Loading() {
  return (
    <div className="ti-wrap" style={{ paddingBlock: 32 }}>
      <SkeletonGrid count={8} />
    </div>
  )
}
