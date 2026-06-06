import { expect, test } from "@playwright/test";

test("app-switcher navigates and sets active state", async ({ page }) => {
  // Start on an app surface (the app-switcher nav lives there, not on the marketing landing).
  await page.goto("/admin");
  await page.getByRole("link", { name: "Concierge" }).first().click();
  await expect(page).toHaveURL(/\/concierge$/);
  await expect(page.getByRole("link", { name: "Concierge" }).first()).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("locale toggle switches EN to RO (cookie + aria-pressed)", async ({ page }) => {
  await page.goto("/concierge");
  // exact:true — name matching is substring by default, and "EN"/"RO" would otherwise
  // match page copy like "Send" / "promotion".
  const en = page.getByRole("button", { name: "EN", exact: true });
  const ro = page.getByRole("button", { name: "RO", exact: true });
  await expect(en).toHaveAttribute("aria-pressed", "true");

  await ro.click();

  // Reliable signals: aria-pressed (client re-render) + the locale cookie. We do NOT
  // assert <html lang>: root-layout attribute updates via router.refresh() are not
  // guaranteed to reflect in the live DOM in the App Router.
  await expect(ro).toHaveAttribute("aria-pressed", "true");
  const cookie = (await page.context().cookies()).find((c) => c.name === "locale");
  expect(cookie?.value).toBe("ro");
});

test("mobile Sheet opens and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // The app-shell mobile Sheet is on the app surfaces (the landing has its own marketing mobile nav).
  await page.goto("/concierge");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Open menu" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Concierge" })).toBeVisible();

  await page.getByRole("button", { name: "Close menu" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
