import { describe, expect, it } from "vitest"
import { formatPlainDate, isPlainDate, todayInIndia } from "@/lib/dates"

describe("plain dates", () => {
  it("shows the same day the operator entered", () => {
    expect(formatPlainDate("2027-01-15")).toMatch(/15 Jan/)
  })

  it("rejects dates that do not exist", () => {
    expect(isPlainDate("2027-02-29")).toBe(false)
    expect(isPlainDate("2028-02-29")).toBe(true)
    expect(isPlainDate("2027-1-5")).toBe(false)
    expect(isPlainDate("2027-01-15T00:00:00Z")).toBe(false)
  })

  it("uses the Indian calendar day for today", () => {
    expect(todayInIndia(new Date("2027-01-14T19:00:00Z"))).toBe("2027-01-15")
    expect(todayInIndia(new Date("2027-01-14T18:00:00Z"))).toBe("2027-01-14")
  })
})
