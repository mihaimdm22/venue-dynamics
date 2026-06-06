import { defineConfig, devices } from "@playwright/test";

/**
 * I7 e2e — a deterministic, key-free smoke of the real demo path on a BUILT app.
 * The model is mocked at the network edge (page.route('**\/api/chat')) in each spec, so e2e never
 * needs an API key and stays stable when I2 swaps the keyword route for a real LLM.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Build + start the real app (not `next dev`) so e2e reflects production output.
    command: `pnpm --filter @venue/web build && pnpm --filter @venue/web start -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // No APP_PASSWORD -> /admin is ungated for the smoke; default locale EN.
    // NEXT_PUBLIC_SITE_URL -> baseURL so the built app's metadataBase resolves to the local
    // server (not the prod domain) during e2e.
    env: { NEXT_PUBLIC_DEFAULT_LOCALE: "en", NEXT_PUBLIC_SITE_URL: baseURL },
  },
});
