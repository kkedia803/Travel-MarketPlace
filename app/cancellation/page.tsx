import { Prose } from "@/components/prose"

export const metadata = { title: "Cancellation" }

export default function Cancellation() {
  return (
    <Prose title="Cancellation" draft>
      <p>Each operator sets the cancellation and refund rules for their trip. They are shown on the trip page before you send a request.</p>
      <p>You can cancel a request or a confirmed booking from My trips until the departure date. Refunds of money paid to an operator are handled by that operator.</p>
    </Prose>
  )
}
