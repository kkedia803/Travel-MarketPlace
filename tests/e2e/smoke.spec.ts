import { expect, test } from "@playwright/test"

test("home page loads with security headers", async ({ page }) => {
  const problems: string[] = []
  page.on("console", (message) => {
    if (/content security policy/i.test(message.text())) problems.push(message.text())
  })
  const response = await page.goto("/")
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  expect(response?.headers()["x-frame-options"]).toBe("DENY")
  expect(response?.headers()["x-powered-by"]).toBeUndefined()
  await page.goto("/trips/sample-manali-weekender")
  await page.getByRole("button", { name: "Add one traveller" }).click()
  expect(problems).toEqual([])
})
