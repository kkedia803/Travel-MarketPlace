/** Money is stored and calculated in whole rupees. */
export function formatRupees(amount: number): string {
  assertRupees(amount)
  return `₹${new Intl.NumberFormat("en-IN").format(amount)}`
}

export function discountedPrice(price: number, discountPercent: number): number {
  assertRupees(price)
  if (!Number.isInteger(discountPercent) || discountPercent < 0 || discountPercent > 90) {
    throw new RangeError("Discount must be a whole number from 0 to 90")
  }
  return Math.round((price * (100 - discountPercent)) / 100)
}

function assertRupees(amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError("Amount must be a non-negative whole number of rupees")
  }
}
