import type { Tone } from "@/components/ui"
import type { Database } from "@/lib/database.types"

export const TRIP_STATUS: Record<Database["public"]["Enums"]["trip_status"], { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  pending_review: { label: "In review", tone: "warn" },
  approved: { label: "Live", tone: "leaf" },
  rejected: { label: "Needs changes", tone: "danger" },
  paused: { label: "Paused", tone: "info" },
  suspended: { label: "Suspended", tone: "danger" },
}
