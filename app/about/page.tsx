import { Prose } from "@/components/prose"

export const metadata = { title: "About" }

export default function About() {
  return (
    <Prose title="About TracoIt">
      <p>Group and backpacking trips are sold all over the place: WhatsApp groups, social pages, agency sites. TracoIt puts departures from independent operators in one list, with the same facts for each.</p>
      <h2 id="booking">How booking works</h2>
      <p>You send a request for seats. The operator accepts or declines, usually within 48 hours. Your seats are confirmed only when they accept, and you pay the operator directly. TracoIt does not take payments today.</p>
      <h2>Operators</h2>
      <p>Operators apply, we verify them, and each trip is reviewed before it appears.</p>
    </Prose>
  )
}
