import { defineConfig, devices } from "@playwright/test";

// I3-seeded e2e harness (I7/W18 own the canonical version — see e2e/README.md).
const PORT = Number(process.env.E2E_PORT ?? 3210);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  expect: { timeout: 10_000 }, // RSC refresh on a cold prod server can exceed the 5s default
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } }, // mobile-Safari engine: the target market
  ],
  // Build once + serve the real production app. I3's routes need no DB.
  // POSIX `PORT=` (no cross-env dep; next start honors PORT since v9.5). webServer.env:
  // APP_PASSWORD="" disables the /admin middleware gate for e2e (Next does not override an
  // already-set process.env var from .env.local); NEXT_PUBLIC_SITE_URL silences the
  // metadataBase build warning so real build errors are not buried in stderr.
  webServer: {
    command: `pnpm --filter @venue/web build && PORT=${PORT} pnpm --filter @venue/web start`,
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    stdout: "pipe",
    stderr: "pipe",
    env: { APP_PASSWORD: "", NEXT_PUBLIC_SITE_URL: baseURL },
  },
});
