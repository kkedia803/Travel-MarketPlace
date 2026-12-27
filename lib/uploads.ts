import { createHash } from "node:crypto"

export type UploadPurpose = "trip-photo" | "operator-logo"

/** Cloudinary signature: SHA-1 of the sorted parameters followed by the API secret. */
export function signParameters(parameters: Record<string, string | number>, secret: string) {
  const payload = Object.keys(parameters).sort().map((key) => `${key}=${parameters[key]}`).join("&")
  return createHash("sha1").update(payload + secret).digest("hex")
}

export function uploadParameters(purpose: UploadPurpose, operatorId: string, now = Math.floor(Date.now() / 1000)) {
  return {
    allowed_formats: "jpg,png,webp",
    folder: `tracoit/${operatorId}/${purpose}`,
    timestamp: now,
    // Resizes on the way in, so an oversized photo cannot be stored as is.
    transformation: "c_limit,w_2400,h_2400",
  }
}
