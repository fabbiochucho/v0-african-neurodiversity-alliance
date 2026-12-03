import { expect, test, type Page } from "@playwright/test"
import { createClient } from "@supabase/supabase-js"

// Signed-in journeys against a throwaway local Supabase (see the e2e-signed-in
// job in .github/workflows/ci.yml). Never point this at production: it signs
// up users and grants them paid plans with the service role key.
const LOCAL = process.env.E2E_LOCAL_SUPABASE === "1"
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""

const PASSWORD = "Test-password-123!"
const email = `e2e-${Date.now()}@example.test`

test.describe.configure({ mode: "serial" })
test.skip(!LOCAL || !/127\.0\.0\.1|localhost/.test(SUPABASE_URL), "needs the local Supabase stack (E2E_LOCAL_SUPABASE=1)")

async function signIn(page: Page) {
  await page.goto("/auth/login")
  await page.getByLabel("Email Address").fill(email)
  await page.getByLabel("Password").fill(PASSWORD)
  const button = page.getByRole("button", { name: "Sign In" })
  // The button waits for the Turnstile check; now and then that never answers, so load the page once more.
  if (!(await button.isEnabled({ timeout: 15_000 }).catch(() => false)) && !(await button.isEnabled())) {
    await page.reload()
    await page.getByLabel("Email Address").fill(email)
    await page.getByLabel("Password").fill(PASSWORD)
  }
  await button.click()
  await page.waitForURL("**/dashboard")
}

let journeyPath = ""

test("sign up", async ({ page }) => {
  await page.goto("/auth/sign-up")
  await page.getByLabel("First Name").fill("Ada")
  await page.getByLabel("Last Name").fill("Tester")
  await page.getByLabel("Email Address").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByLabel("Confirm Password").fill(PASSWORD)
  await page.getByRole("button", { name: "Create Account" }).click()
  await page.waitForURL("**/auth/sign-up-success")
})

test("sign in lands on the dashboard", async ({ page }) => {
  await signIn(page)
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome back")
  // The header knows: it offers the dashboard, not "Sign In".
  const header = page.locator("nav").first()
  await expect(header.getByRole("link", { name: "Dashboard", exact: true })).toBeVisible()
  await expect(header.getByRole("link", { name: "Sign In" })).toHaveCount(0)
})

test("free plan: AI chat is locked", async ({ page }) => {
  await signIn(page)
  await page.goto("/companion")
  await expect(page.getByText("Available on Pro and above")).toBeVisible()
})

test("community: post a discussion", async ({ page }) => {
  await signIn(page)
  const title = `E2E post ${Date.now()}`
  await page.goto("/community")
  await page.getByRole("button", { name: "New Post" }).click()
  await page.getByLabel("Title").fill(title)
  await page.getByLabel("Message").fill("Posted by the signed-in end-to-end test.")
  await page.getByRole("button", { name: "Post", exact: true }).click()
  await expect(page.getByText("Failed to post. Please try again.")).toHaveCount(0)
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByRole("heading", { name: title })).toBeVisible()
})

test("plan builder: create a plan for someone new", async ({ page }) => {
  await signIn(page)
  await page.goto("/iep/generate")
  await page.getByLabel("Name", { exact: true }).fill("Bola Example")
  await page.getByLabel("Age", { exact: true }).fill("9")
  await page.getByLabel("Country", { exact: true }).fill("Nigeria")
  await page.getByRole("button", { name: "Next: support areas" }).click()
  await page.getByRole("button", { name: /^ADHD/ }).click()
  await page.getByRole("button", { name: "Next: goals" }).click()

  await page.getByRole("button", { name: "Add the first goal" }).click()
  await page.getByRole("button", { name: "Next", exact: true }).click() // area: keep the first one
  await page.getByLabel(/Or write your own|Describe the goal/).fill("Ask for a break using a card when overwhelmed")
  await page.getByRole("button", { name: "Next", exact: true }).click()
  await page.getByLabel(/What happens now/).fill("Asks for a break about once a week")
  await page.getByRole("button", { name: "Next", exact: true }).click()
  await page.getByLabel("What does success look like?").fill("Asks for a break before becoming upset, most days")
  await page.getByRole("button", { name: "Add goal", exact: true }).click()

  await page.getByRole("button", { name: "Review plan" }).click()
  await expect(page.getByText("Review Bola Example's plan")).toBeVisible()
  await page.getByRole("button", { name: "Create plan", exact: true }).click()
  await page.waitForURL("**/journey/*")
  journeyPath = new URL(page.url()).pathname
  await expect(page.getByText("Bola Example").first()).toBeVisible()
})

// Nobody on the team reads Arabic layouts by eye in a browser with an account, so this saves
// pictures of the signed-in pages (uploaded by the CI job) and checks nothing spills sideways.
test("Arabic: signed-in pages are right-to-left and fit the screen", async ({ page, context, baseURL }) => {
  test.setTimeout(180_000)
  await signIn(page)
  await context.addCookies([{ name: "anda-lang", value: "ar", url: baseURL! }])
  const pages = ["/dashboard", journeyPath || "/journey", "/iep/generate", "/iep/dashboard", "/iep/progress", "/iep/reports", "/account", "/account/privacy"]
  for (const [width, label] of [[1280, "desktop"], [390, "phone"]] as const) {
    await page.setViewportSize({ width, height: 844 })
    for (const path of pages) {
      await page.goto(path)
      await page.waitForLoadState("networkidle")
      await expect.soft(page.locator("html"), path).toHaveAttribute("dir", "rtl")
      await page.screenshot({ path: `e2e-screenshots/ar-${label}${path.replace(/\/[0-9a-f-]{36}/, "-person").replace(/\//g, "-")}.png`, fullPage: true })
      const spill = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect.soft(spill, `${path} at ${width}px scrolls sideways by ${spill}px`).toBeLessThanOrEqual(1)
    }
  }
})

test("pro plan: AI chat unlocks", async ({ page }) => {
  // Grant Pro the way a successful payment does: an active subscription
  // plus a successful transaction (see entitled_tier in migration 032).
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
  const { data: users, error: listError } = await admin.auth.admin.listUsers()
  expect(listError).toBeNull()
  const user = users.users.find((u) => u.email === email)
  expect(user).toBeTruthy()
  const { data: sub, error: subError } = await admin
    .from("subscriptions")
    .insert({ user_id: user!.id, tier: "pro", status: "active", renewal_date: new Date(Date.now() + 30 * 864e5).toISOString() })
    .select("id")
    .single()
  expect(subError).toBeNull()
  const { error: txError } = await admin
    .from("payment_transactions")
    .insert({ subscription_id: sub!.id, transaction_id: `e2e-${Date.now()}`, status: "successful", amount: 0 })
  expect(txError).toBeNull()

  await signIn(page)
  await page.goto("/companion")
  await expect(page.getByText("Available on Pro and above")).toHaveCount(0)
  // CI has no AI key, so a Pro user sees the "not switched on" message instead of the chat.
  await expect(page.getByText("AI chat isn't switched on yet")).toBeVisible()
})

test("directory: suggest an organisation", async ({ page }) => {
  await page.goto("/directory")
  await page.getByRole("button", { name: "Suggest an organisation" }).click()
  await page.getByLabel("Name *").fill(`E2E Therapy Centre ${Date.now()}`)
  await page.getByLabel("Youngest age served").fill("3")
  await page.getByLabel("Oldest age served").fill("12")
  await page.getByRole("button", { name: "Speech and language therapy" }).click()
  const submit = page.getByRole("button", { name: "Submit", exact: true })
  await expect(submit).toBeDisabled() // until the accuracy box is ticked
  await page.getByLabel(/These details are accurate/).check()
  await submit.click()
  await expect(page.getByRole("heading", { name: "Thank you!" })).toBeVisible()
})

test("owner deletes a person, with the name typed to confirm", async ({ page }) => {
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
  const { data: users } = await admin.auth.admin.listUsers()
  const user = users.users.find((u) => u.email === email)
  const { data: learner, error } = await admin
    .from("learner_profiles")
    .insert({ user_id: user!.id, name: "E2E Person" })
    .select("id")
    .single()
  expect(error).toBeNull()

  await signIn(page)
  await page.goto(`/journey/${learner!.id}/profile`)
  const remove = page.getByRole("button", { name: "Delete E2E Person" })
  await expect(remove).toBeDisabled()
  await page.getByLabel("Type E2E Person to confirm").fill("E2E Person")
  await remove.click()
  await page.waitForURL("**/dashboard")
  const { data: left } = await admin.from("learner_profiles").select("id").eq("id", learner!.id)
  expect(left).toEqual([])
})

test("the header shows the dashboard and sign out when signed in", async ({ page }) => {
  await signIn(page)
  await page.goto("/about")
  const header = page.getByRole("navigation").first()
  await expect(header.getByRole("link", { name: "Dashboard" })).toBeVisible()
  await header.getByRole("button", { name: "Sign out" }).click()
  await expect(header.getByRole("link", { name: "Sign In" })).toBeVisible()
})
