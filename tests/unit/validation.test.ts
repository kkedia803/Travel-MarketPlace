import { describe, expect, it } from "vitest"
import { signParameters } from "@/lib/uploads"
import { bookingSchema, isAllowedImageUrl, profileSchema, slugify } from "@/lib/validation"

describe("validation", () => {
  it("only accepts our own photo addresses", () => {
    expect(isAllowedImageUrl("/photos/a.jpg", "mine")).toBe(true)
    expect(isAllowedImageUrl("https://res.cloudinary.com/mine/image/upload/a.jpg", "mine")).toBe(true)
    expect(isAllowedImageUrl("https://res.cloudinary.com/theirs/a.jpg", "mine")).toBe(false)
    expect(isAllowedImageUrl("//evil.example/a.jpg", "mine")).toBe(false)
    expect(isAllowedImageUrl("javascript:alert(1)", "mine")).toBe(false)
  })

  it("requires consent for every traveller", () => {
    const person = { fullName: "Asha Rao", age: 24, emergencyName: "Meera", emergencyPhone: "9876500000", consent: false }
    const result = bookingSchema.safeParse({
      departureId: "6f1c2b7e-3f4a-4c8e-9a35-0d8d9d1b2a10", phone: "9876543210",
      requestKey: "6f1c2b7e-3f4a-4c8e-9a35-0d8d9d1b2a11", travellers: [person],
    })
    expect(result.success).toBe(false)
  })

  it("makes address-safe names", () => {
    expect(slugify("  Manali & Solang!  ")).toBe("manali-solang")
  })

  it("signs upload parameters in sorted order", () => {
    // SHA-1 of "a=1&b=2secret"
    expect(signParameters({ b: 2, a: 1 }, "secret")).toBe(signParameters({ a: 1, b: 2 }, "secret"))
  })

  it("accepts a phone number typed with dashes or brackets", () => {
    expect(profileSchema.parse({ phone: "+91-98765-43210" }).phone).toBe("+919876543210")
    expect(profileSchema.safeParse({ phone: "call me" }).success).toBe(false)
  })
})
