/**
 * Trip dates are calendar dates ("2027-01-15"), not moments in time.
 * Never build one with `new Date(string)` or `toISOString()`: both shift the day
 * in timezones such as India.
 */
export type PlainDate = `${number}-${number}-${number}`

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

function toUtc(value: string): Date | null {
  const match = PATTERN.exec(value)
  if (!match) return null
  const [, year, month, day] = match.map(Number) as [number, number, number, number]
  const date = new Date(Date.UTC(year, month - 1, day))
  const real =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  return real ? date : null
}

export function isPlainDate(value: string): value is PlainDate {
  return toUtc(value) !== null
}

/** Today's calendar date where the trips run. */
export function todayInIndia(now: Date = new Date()): PlainDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now) as PlainDate
}

export function formatPlainDate(value: PlainDate): string {
  const date = toUtc(value)
  if (!date) throw new RangeError(`Not a calendar date: ${value}`)
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}
