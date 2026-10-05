import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  use: { baseURL: "http://127.0.0.1:3100", trace: "off" },
  projects: [
    { name: "desktop-india", use: { ...devices["Desktop Chrome"], timezoneId: "Asia/Kolkata" } },
    { name: "phone-india", use: { ...devices["Pixel 7"], timezoneId: "Asia/Kolkata" } },
    { name: "desktop-utc", use: { ...devices["Desktop Chrome"], timezoneId: "UTC" } },
  ],
  webServer: {
    command: "npm run start -- --port 3100",
    env: { DESIGN_PREVIEW: "1" },
    url: "http://127.0.0.1:3100/api/health",
    reuseExistingServer: !process.env.CI,
  },
})
