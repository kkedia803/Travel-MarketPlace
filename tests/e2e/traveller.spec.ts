import { expect, test } from "@playwright/test"
import { formatPlainDate, type PlainDate } from "../../lib/dates"
import { ok, service } from "../db/helpers"
import { account, expectAccessible, shot, signIn } from "./helpers"

test("public pages load and are accessible", async ({ page }) => {
  for (const path of ["/", "/trips", "/trips/sample-manali-weekender", "/compare?trips=sample-manali-weekender,sample-udaipur-lakes",
    "/about", "/contact", "/terms", "/sign-in", "/register"]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible()
    await expectAccessible(page)
    await shot(page, path.split("?")[0]!.replaceAll("/", "_") || "home")
  }
  expect((await page.goto("/trips/does-not-exist"))?.status()).toBe(404)
  expect((await page.goto("/design"))?.status()).toBe(200)
})

test("search finds by place from the header and filters by budget", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("searchbox").or(page.getByRole("textbox", { name: "Search trips by place" })).first().fill("Manali")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Trips to Manali")
  await expect(page.getByRole("link", { name: "Manali & Solang Weekender" })).toBeVisible()
  await page.goto("/trips?maxPrice=4600")
  await expect(page.getByRole("link", { name: "Jaisalmer Desert Camp" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Manali & Solang Weekender" })).toHaveCount(0)
  await page.goto("/trips?q=atlantis")
  await expect(page.getByText("We have no destination called")).toBeVisible()
})

test("a traveller requests seats, is accepted, and cancels", async ({ page }) => {
  const traveller = await account("Asha Rao")
  const first = ok(await service.from("departures").select("start_date, trips!inner(slug)")
    .eq("trips.slug", "sample-manali-weekender").order("start_date").limit(1).single())!

  await page.goto("/trips/sample-manali-weekender")
  const date = formatPlainDate(first.start_date as PlainDate)
  await expect(page.getByLabel("Departure")).toContainText(date)
  await page.getByRole("button", { name: "Add one traveller" }).click()
  await expect(page.getByTestId("total")).toHaveText("₹9,998")
  await page.getByRole("button", { name: "Request to book" }).click()

  // Signed out, so sign in first and come back to the same checkout.
  await signIn(page, traveller)
  await expect(page.getByRole("heading", { name: "Review and request" })).toBeVisible()
  for (const [index, name] of ["Asha Rao", "Meera Rao"].entries()) {
    const person = page.getByRole("group", { name: `Traveller ${index + 1}` })
    await person.getByLabel("Full name").fill(name)
    await person.getByLabel("Age").fill("24")
    await person.getByLabel("Emergency contact name").fill("Parent Rao")
    await person.getByLabel("Emergency contact phone").fill("9876500000")
  }
  await page.getByLabel("Your phone (WhatsApp)").fill("9876543210")
  await page.getByText("Share these details with the operator").click()
  await expectAccessible(page)
  await shot(page, "checkout")
  await page.getByRole("button", { name: "Send request" }).click()

  await expect(page.getByRole("heading", { name: "Request sent" })).toBeVisible()
  await expect(page.getByText(date)).toBeVisible()
  await expectAccessible(page)
  await shot(page, "booking-requested")

  // Refreshing keeps the session and the page.
  await page.reload()
  await expect(page.getByRole("heading", { name: "Request sent" })).toBeVisible()

  const id = page.url().split("/").pop()!
  // Stands in for the operator accepting: status and seats change together.
  const booking = ok(await service.from("bookings").update({ status: "accepted" }).eq("id", id).select("departure_id, seats").single())!
  const departure = ok(await service.from("departures").select("seats_taken").eq("id", booking.departure_id).single())!
  ok(await service.from("departures").update({ seats_taken: departure.seats_taken + booking.seats }).eq("id", booking.departure_id))
  await page.reload()
  await expect(page.getByRole("heading", { name: "Seats confirmed" })).toBeVisible()

  await page.goto("/bookings")
  await expect(page.getByText("Manali & Solang Weekender")).toBeVisible()
  await page.goto(`/bookings/${id}`)
  await page.getByRole("button", { name: "Cancel booking" }).click()
  await page.getByRole("button", { name: "Yes, cancel it" }).click()
  await expect(page.getByRole("heading", { name: "Booking cancelled" })).toBeVisible()
})

test("saving and comparing", async ({ page }) => {
  const traveller = await account("Ravi Kumar")
  await page.goto("/sign-in?next=/trips")
  await signIn(page, traveller)
  // A click before the page is interactive does nothing, so retry until it takes.
  await expect(async () => {
    const save = page.getByRole("button", { name: "Save trip" }).first()
    if ((await page.getByRole("button", { name: "Remove from saved" }).count()) === 0) await save.click()
    await expect(page.getByRole("button", { name: "Remove from saved" })).toHaveCount(1, { timeout: 1000 })
  }).toPass()
  await page.goto("/saved")
  await expect(page.getByRole("button", { name: "Remove from saved" })).toHaveCount(1)
  await page.goto("/account")
  await expectAccessible(page)
})

test("sign-in never redirects off the site", async ({ page }) => {
  const traveller = await account("Safe Person")
  await page.goto("/sign-in?next=//example.com/phish")
  await signIn(page, traveller)
  await expect(page).toHaveURL("http://127.0.0.1:3100/")
})
