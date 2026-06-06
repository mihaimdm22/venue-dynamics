# E2E (Playwright + axe) — seeded by I3, owned by I7/W18

```bash
pnpm install
pnpm exec playwright install chromium webkit   # one-time browser download
pnpm e2e                                        # build + serve + run (chromium + webkit)
pnpm e2e:ui                                     # interactive runner
pnpm e2e:report                                 # open the last HTML report
pnpm typecheck:e2e                              # tsc on playwright.config.ts + e2e/**
```

The `webServer` in `playwright.config.ts` does `next build && next start` on port 3210
(no DB needed for I3's routes) with `APP_PASSWORD=""` so the `/admin` middleware gate is
open during tests. Locally it reuses an already-running server.

## What this covers (the I3 chrome only)

- `shell.spec.ts` — the dark nav (banner) + brand mark + skip-link target + the four
  app-switcher links render on `/`, `/concierge`, `/admin`, `/order/demo`; no uncaught errors.
- `nav.spec.ts` — app-switcher navigates + sets `aria-current`; EN→RO locale toggle
  (cookie + `aria-pressed`); mobile Sheet opens/closes at a phone viewport.
- `a11y.spec.ts` — axe WCAG2 A/AA on the nav (`#app-nav`) and on the open mobile Sheet =
  zero critical/serious violations. A full-page sweep is logged informational only —
  the page **bodies** belong to I5/W06/W10, so they do not fail this lane's suite.

## CI

Runs via `.github/workflows/e2e.yml` (a standalone workflow on push to `main` + every PR).
**I7/W18** own the canonical e2e harness (full-page a11y, chat/booking flows, evals, the
coverage gate); **I8** may fold this workflow into the main CI pipeline at integration.
