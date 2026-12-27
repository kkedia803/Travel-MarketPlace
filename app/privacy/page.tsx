import { Prose } from "@/components/prose"

export const metadata = { title: "Privacy" }

export default function Privacy() {
  return (
    <Prose title="Privacy" draft>
      <h2>What we collect</h2>
      <p>Your account details, the trips you save, and for each request: traveller names, ages, emergency contacts and a phone number.</p>
      <h2>Who sees it</h2>
      <p>The operator of a trip you request sees the details for that request. We do not sell your data.</p>
      <h2>Your choices</h2>
      <p>To correct or delete your data, use the contact form. Some records of bookings may need to be kept.</p>
    </Prose>
  )
}
