import { expect, test, type Page } from "@playwright/test"
import { daysFromNow, ok, service } from "../db/helpers"
import { account, expectAccessible, shot, signIn } from "./helpers"

/** Stands in for Cloudinary, which is not available locally. */
async function fakeUploads(page: Page) {
  await page.route("https://api.cloudinary.com/**", (route) =>
    route.fulfill({ json: { secure_url: `https://res.cloudinary.com/local-test-cloud/image/upload/${Date.now()}.jpg` } }),
  )
}

async function visit(page: Page, path: string, who: { email: string; password: string }) {
  await page.goto(`/sign-in?next=${encodeURIComponent(path)}`)
  await signIn(page, who)
  await expect(page).toHaveURL(new RegExp(`${path}$`))
}

test("operator applies, lists a trip, is approved, and accepts a request", async ({ browser }, info) => {
  test.setTimeout(90_000)
  const host = await account("Host Person")
  const boss = await account("Site Admin")
  const traveller = await account("Asha Rao")
  ok(await service.from("profiles").update({ role: "admin" }).eq("id", boss.id))
  const business = `River Trails ${info.project.name} ${Date.now()}`
  const title = `Jibhi Riverside ${info.project.name} ${Date.now()}`
  const context = () => browser.newContext({ ...info.project.use })

  const operator = await (await context()).newPage()
  await fakeUploads(operator)
  await visit(operator, "/operator", host)
  await operator.getByLabel("Business name").fill(business)
  await operator.getByLabel("Business phone (WhatsApp)").fill("9999999999")
  await operator.getByLabel("Business email").fill("host@example.test")
  await operator.getByRole("checkbox").check({ force: true })
  await operator.getByRole("button", { name: "Send application" }).click()
  await expect(operator.getByText("Waiting for verification")).toBeVisible()
  await expectAccessible(operator)

  await operator.getByRole("link", { name: "Add a trip" }).click()
  await operator.getByLabel("Trip name").fill(title)
  await operator.getByLabel("Destination").selectOption({ label: "Jibhi" })
  await operator.getByLabel("Description").fill("Three days by the river with a homestay and meals.")
  await operator.getByLabel("Days").fill("3")
  await operator.getByLabel("Nights").fill("2")
  await operator.getByLabel("Cancellation and refund rules").fill("Full refund until ten days before.")
  await operator.getByRole("button", { name: "Save and continue" }).click()
  await expect(operator.getByRole("heading", { name: "3. Dates and price" })).toBeVisible()

  // Submitting an unfinished listing explains what is missing.
  await operator.getByRole("button", { name: "Submit for review" }).click()
  await expect(operator.getByText("Add an itinerary, a photo")).toBeVisible()

  await operator.getByRole("group", { name: "Day 1" }).getByLabel("Title").fill("Drive in")
  await operator.getByLabel(/Add a photo/).setInputFiles({ name: "river.jpg", mimeType: "image/jpeg", buffer: Buffer.from("test") })
  await expect(operator.getByRole("img", { name: "Photo 1" })).toBeAttached()
  await operator.getByRole("button", { name: "Save plan and photos" }).click()
  await expect(operator.getByText("Draft saved.")).toBeVisible()

  const add = operator.getByRole("form", { name: "Add a departure" })
  await add.getByLabel("Date").fill(daysFromNow(45))
  await add.getByLabel("Pickup point").fill("Majnu ka Tilla")
  await add.getByLabel("Price per person").fill("6000")
  await add.getByLabel("Seats").fill("4")
  await add.getByRole("button", { name: "Add departure" }).click()
  await expect(operator.getByText("0 of 4 seats taken")).toBeVisible()

  await operator.getByText("Stay", { exact: true }).click()
  await operator.getByRole("button", { name: "Save inclusions" }).click()
  await expect(operator.getByText("Draft saved.").last()).toBeVisible()
  await expectAccessible(operator)
  await shot(operator, "operator-listing")
  await operator.getByRole("button", { name: "Submit for review" }).click()
  await expect(operator.getByText("You can still adjust dates and prices.")).toBeVisible()

  const admin = await (await context()).newPage()
  await visit(admin, "/admin", boss)
  const application = admin.getByRole("listitem").filter({ has: admin.getByRole("heading", { name: business }) })
  await application.getByRole("button", { name: "Verify" }).click()
  await expect(application).toHaveCount(0)
  const listing = admin.locator("li.ti-panel").filter({ has: admin.getByRole("heading", { name: title }) })
  await expect(listing.getByText("Majnu ka Tilla")).toBeVisible()
  await shot(admin, "admin-queue")
  await listing.getByRole("button", { name: "Approve trip" }).click()
  await expect(listing).toHaveCount(0)

  const trip = ok(await service.from("trips").select("slug").eq("title", title).single())!
  const buyer = await (await context()).newPage()
  await visit(buyer, `/trips/${trip.slug}`, traveller)
  await buyer.getByRole("button", { name: "Request to book" }).click()
  const person = buyer.getByRole("group", { name: "Traveller 1" })
  await person.getByLabel("Age").fill("24")
  await person.getByLabel("Emergency contact name").fill("Meera Rao")
  await person.getByLabel("Emergency contact phone").fill("9876500000")
  await buyer.getByLabel("Your phone (WhatsApp)").fill("9876543210")
  await buyer.getByText("Share these details with the operator").click()
  await buyer.getByRole("button", { name: "Send request" }).click()
  await expect(buyer.getByRole("heading", { name: "Request sent" })).toBeVisible()

  await operator.goto("/operator")
  await expect(operator.getByText("Asha Rao, 24.")).toBeVisible()
  await expectAccessible(operator)
  await shot(operator, "operator-dashboard")
  await operator.getByRole("button", { name: "Accept" }).click()
  await expect(operator.getByRole("cell", { name: "1 of 4" })).toBeVisible()

  await buyer.reload()
  await expect(buyer.getByRole("heading", { name: "Seats confirmed" })).toBeVisible()
  await expectAccessible(admin)
})

test("others cannot open operator or admin pages", async ({ page }) => {
  await page.goto("/admin")
  await expect(page).toHaveURL(/sign-in/)
  const person = await account("Plain Person")
  await signIn(page, person)
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-in"))
  await page.waitForLoadState("load")
  expect((await page.goto("/admin"))?.status()).toBe(404)
  await page.goto("/operator/trips/new")
  await expect(page).toHaveURL(/\/operator$/)
})
