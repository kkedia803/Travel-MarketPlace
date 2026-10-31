import { expect, test } from "@playwright/test"
import { account, signIn } from "./helpers"

test("signing in works even if the button is clicked before the scripts arrive", async ({ page }) => {
  const who = await account("Slow Phone")
  // A slow connection: the page is visible seconds before it can respond.
  await page.route("**/_next/static/**/*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500))
    await route.continue()
  })
  await page.goto("/sign-in?next=/account", { waitUntil: "commit" })
  await signIn(page, who)
  await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible({ timeout: 15_000 })
})
