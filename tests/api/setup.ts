import { execSync, spawn } from "node:child_process"
import { stack } from "../db/helpers"

export const BASE = "http://127.0.0.1:3200"
export const CRON_SECRET = "local-cron-secret"

/** Builds the app against the local stack and serves it for the API tests. */
export default async function setup() {
  const mail = stack.url.replace(/:\d+$/, ":54324")
  const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: stack.url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: stack.anon,
    SUPABASE_SERVICE_ROLE_KEY: stack.service,
    NEXT_PUBLIC_SITE_URL: BASE,
    CRON_SECRET,
    EMAIL_CAPTURE_URL: mail,
    CLOUDINARY_CLOUD_NAME: "local-test-cloud",
    CLOUDINARY_API_KEY: "local-test-key",
    CLOUDINARY_API_SECRET: "local-test-secret",
  }
  execSync("npx next build", { env, stdio: "pipe" })
  const server = spawn("npx", ["next", "start", "--port", "3200"], { env, stdio: "inherit", detached: true })
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) break
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }
  return () => {
    process.kill(-server.pid!)
  }
}
