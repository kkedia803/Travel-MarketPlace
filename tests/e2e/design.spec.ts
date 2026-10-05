import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("component preview has no serious accessibility problems", async ({ page }) => {
  await page.goto("/design")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Components")
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([])
})

test("nothing scrolls sideways", async ({ page }) => {
  await page.goto("/design")
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})
