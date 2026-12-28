import { expect, test } from "@playwright/test"
import { account, signIn } from "./helpers"

test("a forged session cookie does not sign anyone in", async ({ page, context }) => {
  const claims = Buffer.from(JSON.stringify({ sub: "00000000-0000-0000-0000-000000000001", exp: 4102444800 })).toString("base64url")
  const session = { access_token: `eyJhbGciOiJIUzI1NiJ9.${claims}.forged`, refresh_token: "x", expires_at: 4102444800, token_type: "bearer", user: {} }
  await context.addCookies([{ name: "sb-127-auth-token", value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`, url: "http://127.0.0.1:3100" }])
  await page.goto("/account")
  await expect(page).toHaveURL(/sign-in/)
})

test("the sign-in state survives moving between pages", async ({ page }) => {
  const who = await account("Quick Person")
  await page.goto("/sign-in?next=/account")
  await signIn(page, who)
  await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible()
  await page.goto("/about")
  await page.goto("/bookings")
  await expect(page.getByRole("heading", { level: 1, name: "My trips" })).toBeVisible()
})
