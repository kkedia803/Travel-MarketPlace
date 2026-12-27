import { describe, expect, it } from "vitest"
import { safeNext } from "@/lib/redirects"

describe("safeNext", () => {
  it.each(["/bookings", "/trips?month=2027-01&maxPrice=5000", "/checkout/abc?seats=2"])("keeps %s", (path) => {
    expect(safeNext(path)).toBe(path)
  })

  it.each([
    "//evil.example", "/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "/\\evil.example",
    "/a\\b", "https://evil.example", "javascript:alert(1)", "", "evil",
  ])("refuses %j", (path) => {
    expect(safeNext(path)).toBe("/")
  })
})
