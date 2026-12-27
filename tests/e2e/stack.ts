import { stack } from "../db/helpers"

export const appEnv = {
  NEXT_PUBLIC_SUPABASE_URL: stack.url,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: stack.anon,
  SUPABASE_SERVICE_ROLE_KEY: stack.service,
  NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3100",
  EMAIL_CAPTURE_URL: stack.url.replace(/:\d+$/, ":54324"),
  DESIGN_PREVIEW: "1",
  CLOUDINARY_CLOUD_NAME: "local-test-cloud",
  CLOUDINARY_API_KEY: "local-test-key",
  CLOUDINARY_API_SECRET: "local-test-secret",
}
