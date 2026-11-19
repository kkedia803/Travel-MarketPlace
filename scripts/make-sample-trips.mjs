// Takes openly licensed photos from Wikimedia Commons, uploads them to your Cloudinary account and
// writes the SQL that adds sample trips. Keys are read from your env file and never printed:
//   node --env-file=.env.local scripts/make-sample-trips.mjs seller@example.com 9876543210
import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"

const [email, phone] = process.argv.slice(2)
if (!email?.includes("@") || !/^\+?[0-9]{8,15}$/.test(phone ?? "")) {
  console.error("Usage: node scripts/make-sample-trips.mjs <seller email> <whatsapp number, digits only>")
  process.exit(1)
}

const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = process.env
if (!cloud || !apiKey || !apiSecret) {
  console.error("CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are needed.")
  console.error("Put them in .env.local and run with: node --env-file=.env.local scripts/make-sample-trips.mjs ...")
  process.exit(1)
}

const UPLOAD = process.env.SAMPLE_CLOUDINARY_API ?? `https://api.cloudinary.com/v1_1/${cloud}/image/upload`
const API = process.env.SAMPLE_WIKI_API ?? "https://commons.wikimedia.org/w/api.php"
const HEADERS = { "User-Agent": "TracoItSampleData/1.0 (one-off sample photo download)" }
const FREE = /^(cc0|public domain|cc by(-sa)? [0-9.]+( [a-z]{2})?)$/i
const PER_PLACE = 3
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function get(url) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    const response = await fetch(url, { headers: HEADERS })
    if (response.ok) return response
    if (response.status !== 429) throw new Error(`${response.status} for ${url}`)
    console.log("  the photo site asked us to slow down, waiting...")
    await pause(15_000 * attempt)
  }
  throw new Error("The photo site is still refusing. Wait a few minutes and run this again.")
}

/** Signed upload. The same name is used each time, so running again replaces rather than duplicates. */
async function upload(bytes, name) {
  const fields = { overwrite: "true", public_id: `tracoit/samples/${name}`, timestamp: String(Math.floor(Date.now() / 1000)) }
  const payload = Object.keys(fields).sort().map((key) => `${key}=${fields[key]}`).join("&")
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  form.append("api_key", apiKey)
  form.append("signature", createHash("sha1").update(payload + apiSecret).digest("hex"))
  form.append("file", new Blob([bytes], { type: "image/jpeg" }), `${name}.jpg`)
  const response = await fetch(UPLOAD, { method: "POST", body: form })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || !result.secure_url) {
    throw new Error(`Cloudinary refused the upload: ${result.error?.message ?? response.status}`)
  }
  return result.secure_url
}

const text = (value) => (value ?? "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
const wanted = JSON.parse(await readFile("supabase/samples/photos.json", "utf8"))
const trips = JSON.parse(await readFile("supabase/samples/trips.json", "utf8"))
await mkdir("public/samples", { recursive: true }) // holds only the photo credit list

const credits = []
const images = {}
for (const [place, files] of Object.entries(wanted)) {
  const query = new URLSearchParams({
    action: "query", format: "json", prop: "imageinfo", iiprop: "url|extmetadata|mime", iiurlwidth: "1280",
    titles: files.map(([name]) => `File:${name}`).join("|"),
  })
  const { query: result } = await (await get(`${API}?${query}`)).json()
  const original = new Map((result.normalized ?? []).map((n) => [n.to, n.from]))
  const byTitle = new Map(Object.values(result.pages).map((page) => [original.get(page.title) ?? page.title, page.imageinfo?.[0]]))

  images[place] = []
  for (const [name, alt] of files) {
    if (images[place].length === PER_PLACE) break
    const info = byTitle.get(`File:${name}`)
    const license = text(info?.extmetadata?.LicenseShortName?.value)
    if (!info || info.mime !== "image/jpeg" || !FREE.test(license)) continue
    const file = `${place}-${images[place].length + 1}`
    const url = await upload(Buffer.from(await (await get(info.thumburl)).arrayBuffer()), file)
    images[place].push({ url, alt })
    credits.push({
      file, url, alt, license, licenseUrl: info.extmetadata?.LicenseUrl?.value ?? "",
      author: text(info.extmetadata?.Artist?.value) || "Unknown", source: info.descriptionurl,
    })
    await pause(1_000)
  }
  console.log(`${place}: ${images[place].length} photos`)
}

const ready = trips.map((trip) => ({ ...trip, images: images[trip.dest] ?? [] })).filter((trip) => trip.images.length)
const json = JSON.stringify(ready, null, 1)
const quote = (value) => value.replaceAll("'", "''")
const sql = (await readFile("supabase/samples/template.sql", "utf8"))
  .replace("__TRIPS__", () => json)
  .replace("__SELLER_EMAIL__", () => quote(email))
  .replace("__WHATSAPP_NUMBER__", () => quote(phone))

await writeFile("public/samples/credits.json", JSON.stringify(credits, null, 1) + "\n")
await writeFile("sample-trips.sql", sql)
console.log(`\nDone: ${ready.length} trips, ${credits.length} photos.`)
console.log("1. Run sample-trips.sql in the Supabase SQL editor.")
console.log("2. Commit and push public/samples/credits.json so the photo credits page lists these photos.")
