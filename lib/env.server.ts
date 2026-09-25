import "server-only"

/** Server-only settings. Optional integrations are switched off when unset. */
export const serverEnv = {
  serviceRoleKey: () => required("SUPABASE_SERVICE_ROLE_KEY"),
  cronSecret: () => process.env.CRON_SECRET,
  turnstileSecret: () => process.env.TURNSTILE_SECRET_KEY,
  resendKey: () => process.env.RESEND_API_KEY,
  emailFrom: () => process.env.EMAIL_FROM ?? "TracoIt <no-reply@example.com>",
  emailCaptureUrl: () => process.env.EMAIL_CAPTURE_URL,
  siteUrl: () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  cloudinary: () => {
    const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env
    return cloud && key && secret ? { cloud, key, secret } : null
  },
}

function required(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`)
  return value
}
