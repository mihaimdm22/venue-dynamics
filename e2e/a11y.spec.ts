import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/concierge", "/admin", "/order/demo"];

for (const route of ROUTES) {
  test(`a11y: nav has no critical/serious axe violations on ${route}`, async ({ page }) => {
    await page.goto(route);

    // Strict gate: scope to the I3-owned nav by its id. A CSS `header` selector would also
    // match the inner <header> the concierge page renders inside <main> (other lanes' code);
    // `#app-nav` matches only the explicit id on AppNav's <header>.
    const nav = await new AxeBuilder({ page })
      .include("#app-nav")
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const serious = nav.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(
      serious,
      `nav a11y violations on ${route}: ${JSON.stringify(serious.map((v) => v.id))}`,
    ).toEqual([]);

    // Informational: full-page sweep (does NOT fail — page bodies are other lanes').
    const full = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    if (full.violations.length) {
      console.log(
        `[a11y info] ${route} full-page:`,
        full.violations.map((v) => v.id),
      );
    }
  });
}

// The mobile Sheet portals to document.body (outside #app-nav), so the nav scan never
// sees it. Scan the open dialog explicitly.
test("a11y: the mobile Sheet has no critical/serious violations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const sheet = await new AxeBuilder({ page })
    .include("[role='dialog']")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  const serious = sheet.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(serious, `sheet a11y: ${JSON.stringify(serious.map((v) => v.id))}`).toEqual([]);
});
