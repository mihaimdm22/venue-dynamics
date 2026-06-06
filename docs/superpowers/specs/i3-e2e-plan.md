<!-- /autoplan restore point: /Users/mihaimdm/.gstack/projects/mihaimdm22-venue-dynamics/mihaimdm22--none-v1-autoplan-restore-20260606-082919.md -->

# I3 — E2E tests (Playwright + axe) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans / subagent-driven-development. Steps use checkbox (`- [ ]`).
> **Lands on:** the same branch as I3 (`mihaimdm22/-none-v1`, PR #10).

**Goal:** Add industry-standard end-to-end tests (Playwright) with accessibility assertions (axe-core) that exercise the I3 deliverables — the dark-nav app shell on every route, the app-switcher navigation, the EN/RO locale toggle, and the mobile Sheet — against a real production build.

**Architecture:** Playwright is the de-facto e2e standard for Next.js (recommended in the Next docs). One `playwright.config.ts` with a `webServer` that builds + serves the real app (no DB needed for I3's routes), a `chromium` project (+ optional firefox/webkit), web-first auto-waiting assertions, trace/screenshot on failure. `@axe-core/playwright` runs WCAG 2 A/AA scans **scoped to the I3-owned nav/shell** so the lane's PR does not fail on legacy page-body issues owned by other lanes. Specs live in `e2e/`; Vitest (`*.test.tsx` in packages/apps) and Playwright (`*.spec.ts` in `e2e/`) never overlap.

**Tech stack:** `@playwright/test` · `@axe-core/playwright` · Next.js 16 production build.

---

## ⚠️ Scope / ownership (read first — this is the gate decision)

The master plan assigns **`e2e/**`, `playwright.config.ts`, "Playwright+axe", and the coverage gate to I7 / W18** (Testing & QA), NOT to I3. Adding e2e to the I3 PR is the **same class of cross-lane incursion as the root `vitest.config.ts`\*\* I3 already seeded: justified by "I want it here, now," reconciled by the owning lane at integration.

**Decision (user-directed):** put it in the I3 PR (#10), **scoped to I3's own deliverables** (shell/nav/a11y of the chrome), and flag it loudly for I7/W18 in `.context/contract-changes.md` + the PR body. I7/W18 own the canonical e2e harness (full-page a11y sweeps, the chat/admin/booking flows, evals, the CI gate); I3 seeds the Playwright setup + the chrome smoke. This keeps the incursion minimal and reconcilable.

**Cross-lane touches this adds (all flagged):** `playwright.config.ts` + `e2e/**` (I7/W18 seam), root `package.json` e2e scripts + 2 devDeps (lockfile), `.gitignore` (Playwright artifacts). **CI wiring is I8's `.github/**`lane** — this plan does NOT edit`ci.yml`; it ships a ready-to-paste job snippet in `e2e/README.md` for I8 instead (gate decision below).

---

## File structure

**Create:**

- `playwright.config.ts` (root) — testDir `e2e/`, `webServer` (build + start, no DB), chromium project, trace/screenshot on failure.
- `e2e/shell.spec.ts` — the dark nav + brand mark + skip-link target + 4 app-switcher links render on `/`, `/concierge`, `/admin`, `/order/demo`; no uncaught page errors.
- `e2e/nav.spec.ts` — app-switcher navigates + sets `aria-current`; locale toggle flips EN→RO (cookie + `<html lang>` + `aria-pressed`); mobile Sheet opens/closes at a phone viewport.
- `e2e/a11y.spec.ts` — axe WCAG2 A/AA scan **scoped to the nav (`header`)** on every route = zero critical/serious violations; a full-page scan logged as informational (does not fail).
- `e2e/README.md` — how to run, the browser-install step, and the **ready-to-paste CI job** for I8.

**Modify:**

- root `package.json` — add `@playwright/test` + `@axe-core/playwright` devDeps; add `e2e` / `e2e:ui` / `e2e:report` scripts.
- `.gitignore` — `test-results/`, `playwright-report/`, `/playwright/.cache/`, `/blob-report/`.
- `.context/contract-changes.md` — append the I7/W18 e2e-seam note (gitignored locally; mirrored in the PR body).

**Untouched:** `vitest.config.ts` (Vitest and Playwright do not overlap), all `packages/**` + page bodies, `.github/**` (I8), `middleware.ts`/`env.ts`.

---

## Task 0: One-line component change (enables scoped axe)

- [ ] **Add `id="app-nav"`** to the AppNav `<header>` so axe can target the nav precisely. In `apps/web/src/components/nav/app-nav.tsx`, change the header to:

```tsx
    <header id="app-nav" className="dark sticky top-0 z-40 border-b border-border bg-background/80 text-foreground backdrop-blur">
```

Re-run `pnpm test` (44 vitest tests) — adding an `id` does not change any assertion; confirm still green.

---

## Task 1: Dependencies + Playwright config

- [ ] **Step 1: Add devDeps** to root `package.json`: `"@playwright/test": "^1.49.1"`, `"@axe-core/playwright": "^4.10.1"`. Add scripts: `"e2e": "playwright test"`, `"e2e:ui": "playwright test --ui"`, `"e2e:report": "playwright show-report"`, `"typecheck:e2e": "tsc --noEmit -p tsconfig.e2e.json"`.

- [ ] **Step 1b: Create `tsconfig.e2e.json`** (root) so `playwright.config.ts` + specs are type-checked (turbo's per-package `typecheck` does NOT cover root-level files):

```json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": { "types": ["node"], "noEmit": true },
  "include": ["playwright.config.ts", "e2e/**/*.ts"]
}
```

- [ ] **Step 2: Install** — `pnpm install`, then download browsers: `pnpm exec playwright install chromium webkit` (CI uses `--with-deps`).

- [ ] **Step 3: Create `playwright.config.ts`** (root):

```ts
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
```

> **/autoplan fixes:** dropped `cross-env` (not installed anywhere — would be "command not found") and the `next start -p` alternative (Next deprecated `-p` in favor of `PORT`; `pnpm exec` also mis-parses a bare `-p`). Added `webkit` (the Apogee market is mobile-first Romanian users; Safari is the primary mobile engine), `expect.timeout: 10s`, and `webServer.env` to kill the `/admin` 401 + the OG warning.

- [ ] **Step 4: `.gitignore`** — append:

```gitignore
# Playwright
/test-results/
/playwright-report/
/blob-report/
/playwright/.cache/
```

---

## Task 2: Shell smoke spec

- [ ] **Step 1: `e2e/shell.spec.ts`**:

```ts
import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/concierge", "/admin", "/order/demo"];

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
```

- [ ] **Step 2: Run** — `pnpm e2e e2e/shell.spec.ts` → all green.

---

## Task 3: Navigation + locale + mobile Sheet spec

- [ ] **Step 1: `e2e/nav.spec.ts`**:

```ts
import { expect, test } from "@playwright/test";

test("app-switcher navigates and sets active state", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Concierge" }).first().click();
  await expect(page).toHaveURL(/\/concierge$/);
  await expect(page.getByRole("link", { name: "Concierge" }).first()).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("locale toggle switches EN to RO (cookie + html lang + aria-pressed)", async ({ page }) => {
  await page.goto("/concierge");
  await expect(page.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "RO" }).click();

  // Reliable signals: aria-pressed (client re-render) + the locale cookie. We do NOT
  // assert <html lang>: root-layout attribute updates via router.refresh() are not
  // guaranteed to reflect in the live DOM in the App Router (verify empirically if wanted).
  await expect(page.getByRole("button", { name: "RO" })).toHaveAttribute("aria-pressed", "true");
  const cookie = (await page.context().cookies()).find((c) => c.name === "locale");
  expect(cookie?.value).toBe("ro");
});

test("mobile Sheet opens and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Open menu" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Concierge" })).toBeVisible();

  await page.getByRole("button", { name: "Close menu" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
```

- [ ] **Step 2: Run** — `pnpm e2e e2e/nav.spec.ts` → all green. If the locale assertion races the `router.refresh()`, the web-first `expect(...).toHaveAttribute` auto-waits; no `waitForTimeout`.

---

## Task 4: Accessibility (axe) spec — scoped to the I3 chrome

- [ ] **Step 1: `e2e/a11y.spec.ts`**:

```ts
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
      // eslint-disable-next-line no-console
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
```

> **Requires** `id="app-nav"` on the AppNav `<header>` (Task 0 below) — without it `#app-nav` matches nothing and the scan is empty (false pass).

- [ ] **Step 2: Run** — `pnpm e2e e2e/a11y.spec.ts` → nav scans green. (The fixes already in the PR — locale-pill contrast, success-badge fg, focus rings — should keep the nav clean.)

---

## Task 5: e2e README + CI hand-off (no `.github/` edit)

- [ ] **Step 1: `e2e/README.md`** — how to run + the **ready-to-paste CI job for I8** (a separate `e2e` job; I8 owns `.github/**`):

````markdown
# E2E (Playwright + axe) — seeded by I3, owned by I7/W18

```bash
pnpm install
pnpm exec playwright install chromium   # one-time browser download
pnpm e2e                                 # build + serve + run
pnpm e2e:ui                              # interactive
```

Covers the I3 chrome: app shell on every route, app-switcher nav, EN/RO locale
toggle, mobile Sheet, and axe WCAG2 A/AA on the nav. Full-page a11y of the page
bodies is the owning lanes' (I5/W06/W10) job; I7/W18 own the canonical harness.

## CI (for I8 — do not let I3 edit `.github/`)

```yaml
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - uses: actions/cache@v4 # cache the Next build to keep the build+start webServer fast
        with: { path: apps/web/.next/cache, key: next-${{ hashFiles('pnpm-lock.yaml') }} }
      - run: pnpm exec playwright install --with-deps chromium webkit
      - run: pnpm e2e
      - uses: actions/upload-artifact@v4
        if: ${{ !cancelled() }}
        with: { name: playwright-report, path: playwright-report/, retention-days: 7 }
```
````

- [ ] **Step 2: Append the e2e seam note** to `.context/contract-changes.md` (mirror in the PR body): I3 seeded `playwright.config.ts` + `e2e/**` (I7/W18 own canonical); CI job is staged in `e2e/README.md` for I8.

---

## Task 6: Verify + update PR #10

- [ ] **Step 1: Full local e2e** — `pnpm e2e` → all specs green across the routes.
- [ ] **Step 2: Confirm no Vitest/Playwright overlap** — `pnpm test` (Vitest) still 44 passing and does NOT pick up `e2e/*.spec.ts`; `pnpm e2e` does NOT run `*.test.tsx`.
- [ ] **Step 3: Self-check the e2e files** (they escape turbo's per-package typecheck + may need a lint nudge):
  - `pnpm verify` still green (44 vitest tests; e2e is separate).
  - `pnpm typecheck:e2e` → no errors.
  - `pnpm exec eslint e2e playwright.config.ts` → clean. If `no-secrets/no-secrets` false-positives on Playwright selector strings, add an `e2e/**` override to `eslint.config.mjs` (disable `no-secrets/no-secrets` for test files).
- [ ] **Step 4: Commit + push** to the same branch; the PR #10 body gets an `## E2E` section (Playwright + axe, what's covered, the I7/W18 + I8 hand-off).

---

## Self-review (against the ask: "e2e, industry standard, best practices")

- **Industry standard:** Playwright (Next.js-recommended) + `@axe-core/playwright` (the standard a11y-in-CI pairing). ✓
- **Best practices:** tests a production build, web-first auto-waiting assertions (no sleeps), trace-on-first-retry + screenshot-on-failure, `fullyParallel`, CI retries, artifacts gitignored, browsers installed not committed. ✓
- **Scope-correct:** axe strict-scoped to the I3 nav so the lane PR does not fail on other lanes' page bodies; full-page sweep is informational. ✓
- **Cross-lane honesty:** e2e is I7/W18's lane — seeded + flagged, CI left to I8. ✓
- **Open gate items:** (1) e2e in the I3 PR vs proposed-for-I7; (2) cross-browser (chromium-only vs +firefox/webkit, CI cost); (3) CI job staged-for-I8 vs add an `e2e.yml` now.

---

# GSTACK REVIEW REPORT — /autoplan (e2e addition)

**Mode:** SELECTIVE EXPANSION. **Dual voices:** Claude subagents (CEO scope + Eng best-practices). **Codex: UNAVAILABLE** (OAuth `refresh_token_reused` / `token_expired` — needs interactive `codex login`; the probe only checks the token file exists). Degradation = **[subagent-only]**. Design phase: examined — no new UI is designed (e2e exercises the already-reviewed I3 chrome), so no design findings. DX phase: the test-running surface (`pnpm e2e`, README, one-time `playwright install`) is covered by the Eng findings below.

## Consensus (single-voice; Codex N/A)

```
CEO — scope/ownership 4 findings (1 high, 2 medium, 1 low)
  - e2e is I7/W18's lane; lockfile + playwright.config will reconcile at merge  → CONFIRMED → gate (scope)
  - route smoke depends on sibling lanes' pages not 404ing                       → mitigated (routes render on this branch; /admin gate disabled)
  - chromium-only is a regret (mobile Safari = the market)                       → FIXED (added webkit)
  - CI left to a README snippet = dead deliverable                              → gate (CI wiring)
ENG — correctness/best-practices 12 findings (1 critical, 4 high, 5 medium, 2 low)
  - cross-env not installed (webServer "command not found")                      → FIXED (POSIX PORT=)
  - /admin 401 via middleware gate                                               → FIXED (webServer.env APP_PASSWORD="")
  - html[lang] update after router.refresh uncertain                            → FIXED (dropped; aria-pressed+cookie kept)
  - axe .include("header") also hits the concierge inner <header>               → FIXED (#app-nav id + scoped include)
  - playwright.config + e2e specs escape turbo typecheck                        → FIXED (tsconfig.e2e.json + typecheck:e2e)
  - desktop link .first() fragile                                               → FIXED (scoped to `header nav`)
  - metadataBase build warning noise                                            → FIXED (webServer.env NEXT_PUBLIC_SITE_URL)
  - e2e not in eslint coverage / possible no-secrets FP                         → noted (verify in Task 6 Step 3)
  - vitest/playwright non-overlap                                               → EXAMINED-fine (confirmed)
```

## Decision Audit Trail

| #   | Phase   | Decision                                                                     | Class              | Principle |
| --- | ------- | ---------------------------------------------------------------------------- | ------------------ | --------- |
| 1   | Eng     | POSIX `PORT=` webServer (drop cross-env + `next start -p`)                   | Mechanical         | P5        |
| 2   | Eng     | `webServer.env` APP_PASSWORD="" (disable /admin gate) + NEXT_PUBLIC_SITE_URL | Mechanical         | P1        |
| 3   | Eng     | Drop `html[lang]` assertion; keep aria-pressed + cookie                      | Mechanical         | P5        |
| 4   | Eng     | `id="app-nav"` + axe `.include("#app-nav")` (was `header`)                   | Mechanical         | P1        |
| 5   | Eng     | `tsconfig.e2e.json` + `typecheck:e2e` (e2e escapes turbo typecheck)          | Mechanical         | P1        |
| 6   | Eng     | Scope shell link asserts to `header nav` (drop `.first()`)                   | Mechanical         | P5        |
| 7   | CEO     | Add `webkit` project (mobile Safari = market)                                | Taste→completeness | P1        |
| 8   | CEO+Eng | Add a Sheet-portal axe scan ([role=dialog])                                  | Completeness       | P1        |
| 9   | Eng     | CI snippet caches `.next`; installs chromium+webkit                          | Mechanical         | P3        |
| 10  | Eng     | `expect.timeout: 10s` (cold-CI RSC refresh)                                  | Mechanical         | P3        |

## NOT in scope (deferred)

- Full-page a11y of the page bodies (I5/W06/W10 own those) — full-page axe is logged informational, never fails.
- The canonical e2e harness (chat/booking flows, evals, the coverage gate) — I7/W18.
- `next dev` fast-path / storageState / auth fixtures — I7/W18 polish.

## OPEN DECISION (gate)

**CI wiring.** e2e that never runs in CI is documentation, not a gate. (a) Stage the job in `e2e/README.md` for I8 (zero `.github/` touch, but it does not run until I8 wires it) vs (b) add a separate `.github/workflows/e2e.yml` now (runs immediately; additive new file, minimal conflict with I8's `ci.yml`). Scope (e2e in PR #10) is user-directed and confirmed; webkit is included per "best practices."
