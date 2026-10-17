import { expect, test } from "@playwright/test"
import { expectAccessible } from "./helpers"

test("component preview is accessible", async ({ page }) => {
  await page.goto("/design")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Components")
  await expectAccessible(page)
})
