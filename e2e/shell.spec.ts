import { expect, test } from "@playwright/test";

// The app-switcher chrome (AppShell) is scoped to the app surfaces; the public landing ("/")
// has its own marketing SiteHeader and is asserted in landing.spec.ts instead.
const ROUTES = ["/concierge", "/admin", "/order/demo"];

for (const route of ROUTES) {
  test(`app shell renders on ${route}`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await page.goto(route);

    // Dark Ink nav chrome (the <header> = banner landmark) + brand mark.
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("link", { name: /Apogee/i })).toBeVisible();
    // Skip-link target wrapper exists.
    await expect(page.locator("#main-content")).toBeAttached();
    // App-switcher links in the DESKTOP nav. Scope to `header nav` so we assert the
    // visible desktop list, not the (closed, unmounted) mobile-sheet copy via .first().
    const nav = page.locator("header nav");
    for (const name of ["Concierge", "Admin", "Class Plan", "Landing"]) {
      await expect(nav.getByRole("link", { name })).toBeVisible();
    }

    expect(pageErrors, `uncaught errors on ${route}`).toEqual([]);
  });
}
