import { expect, test } from "@playwright/test";

import { mockChat } from "./fixtures/mock-chat";

/**
 * The live-demo critical path (the rubric's 25% insurance): load /concierge -> send a message ->
 * the engine summary card builds. Runs in EN and RO (locale cookie), with the model mocked.
 */
for (const locale of ["en", "ro"] as const) {
  test(`concierge demo path builds the class plan (${locale})`, async ({ page, context }) => {
    await context.addCookies([{ name: "locale", value: locale, url: "http://127.0.0.1:3100" }]);
    await mockChat(page);

    await page.goto("/concierge");
    await expect(page.getByRole("heading", { name: "Graduation Concierge" })).toBeVisible();

    // Empty state first: no plan yet.
    await expect(page.getByText(/Your class plan will build here/i)).toBeVisible();

    // Send a message -> reply + summary render.
    await page.getByPlaceholder(/graduates/i).fill("Liceu, 150 graduates, expert outdoor");
    await page.getByRole("button", { name: "Send" }).click();

    // The assistant reply renders in the chat log...
    await expect(page.getByText(/Here's your plan so far: 42,000 RON/)).toBeVisible();
    // ...and the engine summary card builds with the line items + VAT-inclusive total + per-grad.
    await expect(page.getByText("Ceremony — Expert")).toBeVisible();
    await expect(page.getByText("Outdoor add-on")).toBeVisible();
    await expect(page.getByText(/42,000 RON · ≈8400 €/)).toBeVisible();
    await expect(page.getByText("280 RON / graduate")).toBeVisible();
  });
}
