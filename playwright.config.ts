import { defineConfig, devices } from "@playwright/test"
import { appEnv } from "./tests/e2e/stack"

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/seed.ts",
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 2,
  // Reduced motion, so that checks never sample a colour halfway through a transition.
  use: { baseURL: "http://127.0.0.1:3100", trace: "off", contextOptions: { reducedMotion: "reduce" } },
  projects: [
    { name: "desktop-india", use: { ...devices["Desktop Chrome"], timezoneId: "Asia/Kolkata" } },
    { name: "phone-india", use: { ...devices["Pixel 7"], timezoneId: "Asia/Kolkata" } },
    { name: "desktop-utc", use: { ...devices["Desktop Chrome"], timezoneId: "UTC" } },
  ],
  webServer: {
    command: "npm run build && npm run start -- --port 3100",
    env: appEnv,
    url: "http://127.0.0.1:3100/api/health",
    timeout: 240_000,
    reuseExistingServer: false,
  },
})
