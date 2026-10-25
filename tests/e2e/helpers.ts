import AxeBuilder from "@axe-core/playwright"
import { expect, type Page } from "@playwright/test"
import { randomUUID } from "node:crypto"
import { service } from "../db/helpers"

export async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([])
  // Compare with the device width: a phone's layout viewport silently grows to fit content that is too wide.
  expect(await page.evaluate(() => document.documentElement.scrollWidth), "sideways scroll")
    .toBeLessThanOrEqual(page.viewportSize()!.width)
}

export async function account(name: string) {
  const email = `${randomUUID()}@example.test`
  const password = randomUUID()
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } })
  if (error) throw error
  return { email, password, id: data.user.id }
}

export async function signIn(page: Page, who: { email: string; password: string }) {
  await page.getByLabel("Email").fill(who.email)
  await page.getByLabel("Password").fill(who.password)
  await page.getByRole("button", { name: "Sign in", exact: true }).click()
}

export async function shot(page: Page, name: string) {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${test_project(page)}.png`, fullPage: true })
}
const test_project = (page: Page) => ((page.viewportSize()?.width ?? 1280) < 720 ? "phone" : "desktop")
