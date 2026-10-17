import { newAdmin, newOperator, ok, daysFromNow, type Actor } from "../db/helpers"

const SAMPLES = [
  { slug: "sample-manali-weekender", title: "Manali & Solang Weekender", destination: "manali", category: "mountains", price: 4999, discount: 0, photo: "manali1", days: 4 },
  { slug: "sample-jaisalmer-camp", title: "Jaisalmer Desert Camp", destination: "jaisalmer", category: "desert", price: 4499, discount: 0, photo: "desert", days: 3 },
  { slug: "sample-udaipur-lakes", title: "Udaipur Lakes Weekend", destination: "udaipur", category: "heritage", price: 6500, discount: 10, photo: "udaipur1", days: 3 },
  { slug: "sample-kasol-trail", title: "Kasol Backpacking Trail", destination: "kasol", category: "backpacking", price: 5200, discount: 0, photo: "hills", days: 4 },
]

async function addSample(admin: Actor, operator: Actor & { operatorId: string }, sample: (typeof SAMPLES)[number], offset: number) {
  const db = operator.db
  const destination = ok(await db.from("destinations").select("id").eq("slug", sample.destination).single())
  const city = ok(await db.from("cities").select("id").eq("slug", "delhi").single())
  const trip = ok(await db.from("trips").insert({
    operator_id: operator.operatorId, destination_id: destination!.id, slug: sample.slug, title: sample.title,
    description: "Sample listing used for testing. A fixed-date group trip with stay, meals and transport.",
    category: sample.category, duration_days: sample.days, duration_nights: sample.days - 1, group_size_max: 16,
    cancellation_policy: "75% back up to 15 days before. 50% back up to 7 days before. No refund after that.",
  }).select("id").single())!
  ok(await db.from("trip_days").insert([
    { trip_id: trip.id, day_number: 1, title: "Meet and leave", description: "Overnight bus with the group." },
    { trip_id: trip.id, day_number: 2, title: "Explore", description: "A full day out." },
  ]))
  ok(await db.from("trip_images").insert([sample.photo, "lake", "river"].map((photo, position) => (
    { trip_id: trip.id, url: `/placeholder/${photo}.jpg`, position }
  ))))
  ok(await db.from("trip_inclusions").insert([
    { trip_id: trip.id, kind: "stay", included: true, detail: "Triple sharing" },
    { trip_id: trip.id, kind: "meals", included: true, detail: "2 breakfasts, 2 dinners" },
    { trip_id: trip.id, kind: "transport", included: true },
    { trip_id: trip.id, kind: "captain", included: false },
  ]))
  ok(await db.from("departures").insert([14, 28].map((days) => ({
    trip_id: trip.id, city_id: city!.id, start_date: daysFromNow(days + offset), price: sample.price,
    discount_percent: sample.discount, capacity: 60, pickup_point: "Kashmere Gate, Delhi",
  }))))
  ok(await db.rpc("submit_trip", { p_trip: trip.id }))
  ok(await admin.db.rpc("review_trip", { p_trip: trip.id, p_approve: true }))
}

/** Adds clearly-labelled sample listings to the local database, once. */
export default async function seed() {
  const admin = await newAdmin()
  const operator = await newOperator(admin)
  const exists = ok(await admin.db.from("trips").select("id").eq("slug", SAMPLES[0]!.slug))
  if (exists!.length) return
  for (const [index, sample] of SAMPLES.entries()) await addSample(admin, operator, sample, index)
}
