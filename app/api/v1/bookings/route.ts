import { body, signedIn } from "@/lib/api"
import { myBookings, requestSeats } from "@/lib/services/traveller"
import { bookingSchema } from "@/lib/validation"

export const GET = signedIn({}, ({ db, user }) => myBookings(db, user.id))
export const POST = signedIn({ limit: { name: "booking", max: 10, windowSeconds: 3600 } }, async ({ db, request }) =>
  requestSeats(db, await body(request, bookingSchema)),
)
