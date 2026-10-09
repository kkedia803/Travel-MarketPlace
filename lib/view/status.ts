import type { Tone } from "@/components/ui"
import type { Database } from "@/lib/database.types"

type Status = Database["public"]["Enums"]["booking_status"]
type Banner = "info" | "warn" | "success" | "danger"

export const STATUS: Record<Status, { label: string; tone: Tone; banner: Banner; title: string; text: string }> = {
  requested: { label: "Requested", tone: "warn", banner: "warn", title: "Request sent", text: "Your seats are not confirmed yet. The operator has 48 hours to reply." },
  accepted: { label: "Confirmed", tone: "leaf", banner: "success", title: "Seats confirmed", text: "The operator accepted your request. Pay them directly." },
  declined: { label: "Declined", tone: "danger", banner: "danger", title: "Request declined", text: "The operator could not take this request." },
  expired: { label: "Expired", tone: "neutral", banner: "info", title: "Request expired", text: "The operator did not reply in time. You can request another date." },
  cancelled: { label: "Cancelled", tone: "neutral", banner: "info", title: "Booking cancelled", text: "This booking is cancelled." },
  completed: { label: "Completed", tone: "info", banner: "info", title: "Trip completed", text: "Hope it was a good one." },
}
