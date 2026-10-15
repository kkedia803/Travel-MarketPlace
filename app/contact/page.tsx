import { ContactForm } from "@/components/client/contact-form"
import { Prose } from "@/components/prose"

export const metadata = { title: "Contact us" }

export default function Contact() {
  return (
    <Prose title="Contact us">
      <p>Questions about a trip are best asked to the operator on the trip page. For anything about TracoIt, write to us here.</p>
      <ContactForm />
    </Prose>
  )
}
