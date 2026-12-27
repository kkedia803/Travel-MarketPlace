import { describe, expect, it } from "vitest"
import { discountedPrice, formatRupees } from "@/lib/money"

describe("money", () => {
  it("uses Indian digit grouping", () => {
    expect(formatRupees(125000)).toBe("₹1,25,000")
  })

  it("applies a discount and rounds to whole rupees", () => {
    expect(discountedPrice(4999, 20)).toBe(3999)
    expect(discountedPrice(4999, 0)).toBe(4999)
  })

  it("refuses impossible values", () => {
    expect(() => discountedPrice(4999, 500)).toThrow(RangeError)
    expect(() => discountedPrice(-1, 0)).toThrow(RangeError)
    expect(() => formatRupees(10.5)).toThrow(RangeError)
  })
})
