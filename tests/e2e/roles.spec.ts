import { expect, test } from "@playwright/test"
import { newAdmin, newOperator, ok, service } from "../db/helpers"
import { account, expectAccessible, shot, signIn } from "./helpers"

test("category pictures sit side by side", async ({ page }) => {
  await page.goto("/")
  const tiles = page.getByRole("navigation", { name: "Kinds of trip" }).getByRole("link")
  const [first, second] = [await tiles.nth(0).boundingBox(), await tiles.nth(1).boundingBox()]
  expect(second!.y).toBe(first!.y)
  expect(first!.width).toBeLessThan(page.viewportSize()!.width / 2)
  if (page.viewportSize()!.width > 720) {
    const footer = page.getByRole("contentinfo")
    const [trips, company] = [await footer.getByRole("heading", { name: "Trips" }).boundingBox(), await footer.getByRole("heading", { name: "Company" }).boundingBox()]
    expect(company!.y, "footer columns side by side").toBe(trips!.y)
  }
  const headline = await page.getByRole("heading", { level: 1 }).evaluate((h) => Number.parseFloat(getComputedStyle(h).fontSize))
  expect(headline, "hero headline size").toBeGreaterThan(40)
  await expectAccessible(page)
  await shot(page, "home")
})

for (const role of ["admin", "operator"] as const) {
  test(`${role} accounts see only their dashboard`, async ({ page }) => {
    const who = await account(`Only ${role}`)
    if (role === "admin") ok(await service.from("profiles").update({ role }).eq("id", who.id))
    else {
      // Make this account an operator the same way the site does.
      await newOperator(await newAdmin())
      ok(await service.from("profiles").update({ role }).eq("id", who.id))
    }
    await page.goto("/sign-in")
    await signIn(page, who)
    await expect(page).toHaveURL(new RegExp(`/${role}$`))
    for (const path of ["/", "/trips", "/saved", "/bookings", "/compare"]) {
      await page.goto(path)
      await expect(page, path).toHaveURL(new RegExp(`/${role}$`))
    }
    for (const name of ["My trips", "Saved", "Find trips"]) await expect(page.getByRole("link", { name, exact: true }), name).toHaveCount(0)
    await page.goto("/trips/sample-manali-weekender")
    await expect(page.getByRole("button", { name: "Request to book" })).toHaveCount(0)
    await page.goto(`/${role}`)
    await expectAccessible(page)
    await shot(page, `${role}-workspace`)
  })
}
