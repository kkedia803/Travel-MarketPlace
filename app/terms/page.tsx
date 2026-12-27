import { Prose } from "@/components/prose"

export const metadata = { title: "Terms" }

export default function Terms() {
  return (
    <Prose title="Terms of use" draft>
      <h2>What TracoIt is</h2>
      <p>TracoIt lists trips run by independent operators. The operator, not TracoIt, organises and runs each trip and is your counterparty for it.</p>
      <h2>Requests and payment</h2>
      <p>A request is not a confirmed booking until the operator accepts it. Payment is made to the operator outside TracoIt.</p>
      <h2>Your responsibilities</h2>
      <p>Give accurate traveller details, share other people&apos;s details only with their agreement, and check that a trip suits your health and fitness.</p>
      <h2>Reviews</h2>
      <p>Only travellers with a completed booking can review a trip. We may hide reviews that are abusive or not about the trip.</p>
    </Prose>
  )
}
