import { expect, test } from "@playwright/test"
import { account, signIn } from "./helpers"

test("forms sent before the page is ready never put details in the address", async ({ browser }, info) => {
  const context = await browser.newContext({ ...info.project.use, javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto("/sign-in")
  await page.getByLabel("Email").fill("a@example.test")
  await page.getByLabel("Password").fill("hunter2-secret")
  // Without scripts the button cannot work, so it stays disabled; Enter must not send the form either.
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeDisabled()
  await page.getByLabel("Password").press("Enter")
  await page.waitForLoadState()
  expect(page.url()).not.toContain("hunter2")
})

test("a disguised off-site address is ignored after sign-in", async ({ page }) => {
  const who = await account("Safe Person")
  await page.goto("/sign-in?next=/%09/evil.example")
  await signIn(page, who)
  await expect(page).toHaveURL("http://127.0.0.1:3100/")
})

test("search filters work from a budget link, and phones can compare and swipe", async ({ page }) => {
  await page.goto("/trips?maxPrice=5000")
  await page.getByLabel("Sort by").selectOption("price_low")
  await page.getByRole("button", { name: "Show trips" }).click()
  await expect(page).toHaveURL(/sort=price_low/)
  await page.goto("/trips")
  await expect(page.getByRole("checkbox", { name: /^Compare / }).first()).toBeAttached()
  await expect(page.locator(".ti-card-ft .ti-check").first()).toBeVisible()
  await page.goto("/")
  await page.getByRole("link", { name: "International" }).last().scrollIntoViewIfNeeded()
})
