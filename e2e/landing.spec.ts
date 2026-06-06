import { expect, test } from "@playwright/test";

/**
 * Landing smoke against the Apogee Neon rebrand (static page served at "/" via a rewrite).
 * The page copy is injected by its own inline script and defaults to Romanian; we pin `?lang=en`
 * so assertions are deterministic English. The primary CTAs link into the app (/concierge).
 */
test("landing renders the hero", async ({ page }) => {
  await page.goto("/?lang=en");
  await expect(page.getByRole("heading", { name: /planned in one/i })).toBeVisible();
});

test("landing links into the app (concierge reachable, no dead internal nav)", async ({
  page,
  request,
}) => {
  await page.goto("/?lang=en");
  const links = page.getByRole("link");
  const count = await links.count();
  expect(count).toBeGreaterThan(0);

  const hrefs = new Set<string>();
  for (let i = 0; i < count; i++) {
    const href = await links.nth(i).getAttribute("href");
    if (href && href.startsWith("/")) hrefs.add(href);
  }
  expect(hrefs).toContain("/concierge");

  for (const href of hrefs) {
    const res = await request.get(href);
    expect(res.status(), `${href} should resolve`).toBeLessThan(400);
  }
});

test("clicking the primary CTA navigates to the concierge", async ({ page }) => {
  await page.goto("/?lang=en");
  // The landing repeats the "Start a plan" CTA (navbar + hero); both link to the concierge.
  await page.getByRole("link", { name: "Start a plan" }).first().click();
  await expect(page).toHaveURL(/\/concierge$/);
  await expect(page.getByRole("heading", { name: "Graduation Concierge" })).toBeVisible();
});
