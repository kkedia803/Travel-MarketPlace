import { z } from "zod"
import { isPlainDate, todayInIndia } from "@/lib/dates"

export const CATEGORIES = [
  "weekend", "mountains", "treks", "desert", "beaches", "pilgrimage", "heritage", "backpacking", "international",
] as const
export const INCLUSIONS = [
  "stay", "meals", "transport", "captain", "first_aid", "tickets", "camping", "luggage", "trek_lead",
] as const
export const TERMS_VERSION = "2026-09"

const text = (min: number, max: number) => z.string().trim().min(min).max(max)
const phone = z
  .string()
  .transform((value) => value.replace(/[()\-.]/g, "").trim())
  .pipe(z.string().regex(/^\+?[0-9 ]{8,16}$/, "Enter a valid phone number"))
const slugLike = z.string().regex(/^[a-z0-9-]{1,80}$/)
const plainDate = z.string().refine(isPlainDate, "Use a real date as YYYY-MM-DD")
export const uuid = z.uuid()

export const searchSchema = z.object({
  destination: slugLike.optional(),
  city: slugLike.optional(),
  category: z.enum(CATEGORIES).optional(),
  maxPrice: z.coerce.number().int().min(1).max(1_000_000).optional(),
  from: plainDate.optional(),
  to: plainDate.optional(),
  sort: z.enum(["soonest", "price_low", "price_high"]).default("soonest"),
  page: z.coerce.number().int().min(1).max(500).default(1),
})

export const contactSchema = z.strictObject({
  name: text(2, 120),
  email: z.email().max(254),
  subject: text(1, 160),
  message: text(10, 5000),
})

export const profileSchema = z.strictObject({ fullName: text(2, 120).optional(), phone: phone.nullable().optional() })

export const bookingSchema = z.strictObject({
  departureId: uuid,
  roomId: uuid.nullish(),
  phone,
  requestKey: uuid,
  /** What the traveller was shown, so a change in between is caught. */
  expectedTotal: z.number().int().min(1),
  expectedDate: z.string().refine(isPlainDate, "Use a real date as YYYY-MM-DD"),
  travellers: z
    .array(
      z.strictObject({
        fullName: text(2, 120),
        age: z.number().int().min(1).max(100),
        emergencyName: text(2, 120),
        emergencyPhone: phone,
        consent: z.literal(true, { error: "Consent is required" }),
      }),
    )
    .min(1)
    .max(20),
})

export const reviewSchema = z.strictObject({ rating: z.number().int().min(1).max(5), body: text(3, 2000) })
export const noteSchema = z.strictObject({ reason: text(1, 500) })
export const optionalNoteSchema = z.strictObject({ reason: text(1, 500).optional() })

export const operatorSchema = z.strictObject({
  name: text(2, 80),
  about: text(0, 2000).default(""),
  phone,
  email: z.email().max(254),
  acceptTerms: z.literal(true, { error: "Accept the partner terms to continue" }),
})

const tripFields = {
  destinationId: z.number().int().positive(),
  title: text(5, 120),
  description: text(20, 5000),
  category: z.enum(CATEGORIES),
  effort: z.enum(["easy", "moderate", "hard"]),
  durationDays: z.number().int().min(1).max(60),
  durationNights: z.number().int().min(0).max(60),
  groupSizeMax: z.number().int().min(1).max(200).nullable(),
  cancellationPolicy: text(10, 3000),
}

/** Photos must be site files or live in our own Cloudinary account. */
export function isAllowedImageUrl(url: string, cloudName: string | undefined) {
  if (/^\/[A-Za-z0-9._/-]+$/.test(url) && !url.startsWith("//")) return true
  return Boolean(cloudName) && url.startsWith(`https://res.cloudinary.com/${cloudName}/`)
}

const content = {
  days: z.array(z.strictObject({ title: text(2, 120), description: text(0, 2000).optional() })).max(60).optional(),
  images: z.array(z.strictObject({ url: z.string().max(500), alt: text(0, 200).optional() })).max(20).optional(),
  inclusions: z
    .array(z.strictObject({ kind: z.enum(INCLUSIONS), included: z.boolean(), detail: text(0, 200).optional() }))
    .max(INCLUSIONS.length)
    .optional(),
  rooms: z.array(z.strictObject({ name: text(2, 40), extraPrice: z.number().int().min(0).max(1_000_000) })).max(8).optional(),
}

export const tripCreateSchema = z.strictObject({ ...tripFields, ...content })
export const tripUpdateSchema = z.strictObject({ ...tripFields, ...content }).partial()
export const revisionSchema = z
  .strictObject({
    title: tripFields.title, description: tripFields.description, category: tripFields.category,
    effort: tripFields.effort, cancellationPolicy: tripFields.cancellationPolicy,
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Change at least one field")

const departureFields = {
  cityId: z.number().int().positive(),
  startDate: plainDate.refine((value) => value > todayInIndia(), "Choose a future date"),
  price: z.number().int().min(1).max(1_000_000),
  discountPercent: z.number().int().min(0).max(90),
  capacity: z.number().int().min(1).max(200),
  pickupPoint: text(2, 200),
}
export const departureCreateSchema = z.strictObject(departureFields)
export const departureUpdateSchema = z
  .strictObject({ ...departureFields, status: z.enum(["open", "closed", "cancelled"]) })
  .omit({ cityId: true })
  .partial()

export const tripReviewSchema = z.strictObject({ approve: z.boolean(), note: text(1, 500).optional() })
export const revisionReviewSchema = tripReviewSchema.extend({ revisionId: uuid })
export const reviewVisibilitySchema = z.strictObject({ hidden: z.boolean() })
export const operatorStatusSchema = z.strictObject({
  status: z.enum(["verified", "rejected", "suspended"]),
  reason: text(1, 500).optional(),
})

export const uploadSchema = z.strictObject({ purpose: z.enum(["trip-photo", "operator-logo"]) })

export function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60)
}

export const operatorUpdateSchema = z
  .strictObject({ about: text(0, 2000), phone, email: z.email().max(254), logoUrl: z.string().max(500).nullable() })
  .partial()
