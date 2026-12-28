/** Errors that are safe to show to the person using the site. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message)
  }
}

const DATABASE_ERRORS: Record<string, [number, string]> = {
  not_signed_in: [401, "Please sign in."],
  forbidden: [403, "You do not have access to this."],
  not_found: [404, "Not found."],
  not_allowed: [409, "That is not possible in the current state."],
  not_bookable: [409, "This departure is no longer open."],
  departure_passed: [409, "This departure has already left."],
  own_trip: [409, "You cannot book your own trip."],
  invalid_seats: [422, "Choose between 1 and 20 seats."],
  not_enough_seats: [409, "There are not enough seats left."],
  travellers_mismatch: [422, "Add details for every traveller."],
  consent_required: [422, "Each traveller's consent is needed."],
  already_requested: [409, "You already have a request for this departure."],
  invalid_room: [422, "That room option is not available."],
  request_expired: [409, "This request has expired."],
  reason_required: [422, "Please give a reason."],
  departure_has_bookings: [409, "This departure has requests or travellers. Resolve them first."],
  trip_incomplete: [422, "Add an itinerary, a photo, inclusions and a departure before submitting."],
  operator_not_verified: [409, "Verify the operator before approving their trip."],
  not_pending: [409, "There is nothing waiting for review."],
  rate_limited: [429, "Too many requests. Please try again later."],
  traveller_only: [403, "Use a traveller account to book trips."],
  unknown_field: [422, "Those fields cannot be changed this way."],
  price_changed: [409, "The price or date changed while you were booking. Check it and try again."],
  revision_changed: [409, "The operator changed this proposal. Read it again before deciding."],
  name_locked: [409, "A verified operator name can only be changed by TracoIt."],
}

const SQL_STATES: Record<string, [number, string, string]> = {
  "23505": [409, "duplicate", "That already exists."],
  "23503": [409, "in_use", "This is linked to other records."],
  "23514": [422, "invalid", "Some values are not allowed."],
  "23502": [422, "invalid", "A required value is missing."],
  "22P02": [422, "invalid", "Some values are not allowed."],
  "42501": [403, "forbidden", "You do not have access to this."],
  PGRST116: [404, "not_found", "Not found."],
}

export function fromDatabase(error: { message: string; code?: string }): Error {
  const known = DATABASE_ERRORS[error.message]
  if (known) return new AppError(known[0], error.message, known[1])
  const state = error.code ? SQL_STATES[error.code] : undefined
  if (state) return new AppError(state[0], state[1], state[2])
  return new Error(`Database error ${error.code ?? ""}: ${error.message}`)
}

export function unwrap<T>(result: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (result.error) throw fromDatabase(result.error)
  // Writes without a returned representation have no data.
  return result.data as NonNullable<T>
}
