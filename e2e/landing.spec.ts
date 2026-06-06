import { expect, test } from "@playwright/test";

/** Landing smoke: the page loads and every entry link resolves (no 404 during the demo). */
test("landing renders the brand line", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Every event has a peak/i })).toBeVisible();
});

test("every entry link resolves (no dead nav)", async ({ page, request }) => {
  await page.goto("/");
  const links = page.getByRole("link");
  const count = await links.count();
  expect(count).toBeGreaterThan(0);

  const hrefs = new Set<string>();
  for (let i = 0; i < count; i++) {
    const href = await links.nth(i).getAttribute("href");
    if (href && href.startsWith("/")) hrefs.add(href);
  }
  expect(hrefs).toContain("/concierge");
  expect(hrefs).toContain("/admin");

  for (const href of hrefs) {
    const res = await request.get(href);
    expect(res.status(), `${href} should resolve`).toBeLessThan(400);
  }
});

test("clicking 'Start planning' navigates to the concierge", async ({ page }) => {
  await page.goto("/");
  // The landing repeats the CTA (header + hero); either navigates to the concierge.
  await page.getByRole("link", { name: "Start planning" }).first().click();
  await expect(page).toHaveURL(/\/concierge$/);
  await expect(page.getByRole("heading", { name: "Graduation Concierge" })).toBeVisible();
});
