<!-- /autoplan restore point: /Users/mihaimdm/.gstack/projects/mihaimdm22-venue-dynamics/mihaimdm22--none-v1-autoplan-restore-20260606-004904.md -->

# I3 — Design System (shadcn/ui + Apogee theme + app shell + navbar) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a production-grade shadcn/ui design system themed with the Apogee brand tokens, plus a branded app shell + app-switcher navbar (dark Ink nav over a light body), so every later UI lane inherits a cohesive, accessible foundation.

**Architecture:** Tailwind **v4** is CSS-first — `apps/web/src/app/globals.css` owns an `@theme` block that maps Tailwind utility tokens (`bg-brand`, `text-accent`, `font-display`, and shadcn's `bg-background`/`bg-primary`/`border-border`) to Apogee CSS variables (`--apg-*`), which carry the light/dark values. `packages/config/tailwind-preset.ts` is the **typed single source of truth** for those token values (derived from `brand/color/apogee-colors.json`), and `globals.css` mirrors them. shadcn primitives live in `packages/ui/src/components/ui/*`, use the shared `cn`, and re-export from `packages/ui/src/index.ts`. `<AppNav>` (client) + `<AppShell>` render in `layout.tsx` (server) above every route. Locale is **cookie-based** (no path routing), so the EN/RO toggle writes the `locale` cookie and calls `router.refresh()`.

**Tech Stack:** Next.js 16 (App Router) · React 19 · Tailwind v4 (`@tailwindcss/postcss` + `tw-animate-css`) · shadcn/ui (Radix UI + class-variance-authority + lucide-react + sonner) · next-intl 4 (cookie locale) · next/font (Playfair Display / Inter / JetBrains Mono) · Vitest 4 + `@vitejs/plugin-react` + Testing Library + jsdom.

---

## Context the executor must not re-derive

- **Stack reality beats the docs.** `apps/web/package.json` pins **Next ^16.2.7** and **Tailwind ^4.3.0**, even though `ARCHITECTURE.md` says "Next 15 / Tailwind v4." Build for **16 + v4**.
- **Tailwind v4 is CSS-first.** `postcss.config.mjs` = `{ plugins: { "@tailwindcss/postcss": {} } }`. `globals.css` = `@import "tailwindcss";`. There is **no `tailwind.config.*`** and we do **not** add one — theming is via `@theme` in CSS. The "preset" deliverable is satisfied by a typed token module (`tailwind-preset.ts`) that is the SoT the CSS mirrors.
- **Locale is a cookie.** `apps/web/src/i18n/request.ts` reads `cookies().get("locale")` (`"ro"` else `"en"`). `middleware.ts` (I6-owned, do **not** edit) seeds the default. The toggle = set `document.cookie = "locale=ro; path=/; max-age=31536000"` then `router.refresh()`. There is **no** `next-intl` routing/`setLocale`.
- **`Locale = "en" | "ro"`** is exported from `@venue/contracts` (frozen — do not edit).
- **No jsdom test infra exists.** Only `packages/core/src/engine.test.ts` (node). Root `pnpm test` = bare `vitest run` (no config → node env). We add a **Vitest projects** config (node + jsdom). This is the I7 seam but nothing on `main` conflicts — additive, flagged for I7 in the PR + `.context/contract-changes.md`.
- **Every** shadcn/Radix/Testing-Library dep is **missing** from the lockfile → a `pnpm install` is required after editing `package.json`s. The lockfile + `.env.example` are documented reconciled touchpoints in the master plan.
- **No `apps/web/public/` dir and no app-icon files** exist yet — we create them.
- **Do NOT touch:** `packages/contracts`, `packages/{core,catalog,ai,db}`, `apps/web/src/middleware.ts`, `apps/web/src/env.ts`, `apps/web/src/app/(marketing|admin|class)/**` page bodies, `apps/web/src/app/order/[id]/page.tsx` body, `apps/web/src/components/{concierge-client.tsx,chat,admin,toca}`. We add `<AppNav>` in `layout.tsx` _above_ `{children}`; the existing pages render unchanged inside the shell.

### Shell-theme decision (RESOLVED by /autoplan → light body + dark nav)

The brief says layout "applies the dark Ink background class," but the CEO + Design review voices both flagged that a full `<html class="dark">` body breaks the legacy light pages (landing/concierge/admin hardcode `text-zinc-500/600` + `bg-zinc-900` CTAs → ~2.9–3.8:1 on Ink, WCAG-AA fail; dark-on-dark buttons). That contradicts I3's own "no breakage" + "WCAG-AA" deliverables. **Decision (user-approved): light body + dark Ink _nav chrome_.**

- `<html>` gets **no** `dark` class → body uses the light `:root` tokens (`--apg-bg: #fff`, `--apg-fg: #0B1020`), so the legacy zinc/white pages stay legible.
- The **nav** (`<header>`) and the **mobile `<SheetContent>`** carry a scoped `dark` class → inside them the `--apg-*` tokens flip to the Ink/Paper dark values, so the nav is branded-dark immediately. Nav links use white-alpha (theme-independent, visible on Ink in both the header and the sheet).
- Full dark-theme tokens are wired (`.dark` overrides exist), so flipping the whole body to dark later (once I5/W06/W10 rebrand their pages) is a one-line change: add `dark` to `<html>`.
- The Sonner `<Toaster>` is `theme="light"` to match the light body.

---

## File Structure

**Create:**

- `vitest.config.ts` (root) — Vitest 4 `test.projects`: `node` (packages logic) + `jsdom` (ui + web components), `@vitejs/plugin-react`, setup file. _(I7 seam — flagged.)_
- `vitest.setup.ts` (root) — `@testing-library/jest-dom` + jsdom polyfills (ResizeObserver, matchMedia, scrollIntoView, PointerEvent capture) Radix needs.
- `packages/ui/components.json` — shadcn config (new-york, RSC, tsx, cssVariables, aliases).
- `packages/ui/src/components/ui/{button,card,dialog,input,label,select,badge,tabs,sheet,skeleton,sonner}.tsx` — the 11 primitives.
- `packages/ui/src/cn.test.ts`, `packages/ui/src/components/ui/{button,dialog,badge,input}.test.tsx`, `packages/ui/src/class-plan-summary.test.tsx`.
- `apps/web/src/app/fonts.ts` — next/font (display/sans/mono → `--apg-font-*`).
- `apps/web/src/components/nav/{app-nav,nav-links,locale-toggle,brand-mark}.tsx` + `app-nav.test.tsx`, `nav-links.test.tsx`, `locale-toggle.test.tsx`.
- `apps/web/src/components/shell/app-shell.tsx` + `app-shell.test.tsx`.
- `apps/web/public/site.webmanifest`, `apps/web/public/favicon-192.png`, `favicon-512.png`, `icon-maskable-512.png`, `apogee-og.png`, `brand/apogee-logo-horizontal-inverse.svg` (copied from `brand/`).
- `apps/web/src/app/icon.svg`, `apps/web/src/app/apple-icon.png`, `apps/web/src/app/favicon.ico` (copied from `brand/favicon/`).
- `apps/web/src/nav.config.ts` — typed app-switcher route list (shared by desktop + mobile).

**Modify:**

- `packages/config/tailwind-preset.ts` — replace placeholder with typed `apogeeTheme` token SoT (from brand JSON) + Tailwind-shaped `apogeePreset`.
- `packages/config/eslint.base.mjs` — add import-boundary error rules.
- `packages/config/package.json` — export `./tailwind-preset` types if needed (no behavior change expected; only if import path needs it).
- `packages/ui/src/index.ts` — export all primitives + existing `cn`/`ClassPlanSummary`.
- `packages/ui/package.json` — add Radix + cva + lucide-react + sonner deps; add `test` script.
- `apps/web/src/app/globals.css` — `@theme` token map + `--apg-*` vars (light + `.dark`) + shadcn bridge + `tw-animate-css` + base styles.
- `apps/web/src/app/layout.tsx` — fonts on `<html>` (light body, no `dark` class — nav scopes its own), metadata + favicon + manifest + OG, `<AppShell>` wrapping `<AppNav>` + skip link + `{children}` + `<Toaster>`, preserve `NextIntlClientProvider`.
- `apps/web/package.json` — add `@testing-library/*`, `jsdom`, `@vitejs/plugin-react` (devDeps), `test` script.
- root `package.json` — devDeps for Testing Library/jsdom/plugin-react live at root (shared by both jsdom test projects); `test` already = `vitest run` (now picks up `vitest.config.ts`).
- `eslint.config.mjs` (root) — remove the now-duplicated `core/catalog` boundary block (covered by `base.mjs` at `error`). _(Minimal, in-deliverable.)_
- `.env.example` — none needed (no new env). `.context/contract-changes.md` — append the I7 vitest-config heads-up + the lockfile/dep note.

**Coverage scope (must be ≥90% REAL):** all of `packages/ui/src/**` (11 primitives + `cn` + `class-plan-summary`) and `apps/web/src/components/{nav,shell}/**`.

---

## Task 1: Dependencies + Vitest projects harness

**Files:**

- Modify: `packages/ui/package.json`, `apps/web/package.json`, root `package.json`
- Create: `vitest.config.ts`, `vitest.setup.ts`

- [ ] **Step 1: Add UI runtime deps to `packages/ui/package.json`** — add to `dependencies`:

```jsonc
"@radix-ui/react-dialog": "^1.1.6",
"@radix-ui/react-label": "^2.1.2",
"@radix-ui/react-select": "^2.1.6",
"@radix-ui/react-slot": "^1.1.2",
"@radix-ui/react-tabs": "^1.1.3",
"class-variance-authority": "^0.7.1",
"lucide-react": "^0.469.0",
"sonner": "^1.7.4"
```

Add to `devDependencies`: `"react-dom": "^19"`. Add to `scripts`: `"test": "vitest run"`. (clsx + tailwind-merge already present.)

- [ ] **Step 2: Add test deps to root `package.json` `devDependencies`** (shared by both jsdom projects):

```jsonc
"@testing-library/jest-dom": "^6.6.3",
"@testing-library/react": "^16.2.0",
"@testing-library/user-event": "^14.6.1",
"@vitejs/plugin-react": "^5.0.0",
"jsdom": "^26.0.0"
```

Also add `"test": "vitest run"` already exists; add `apps/web` test script in Step 3.

- [ ] **Step 3: Add `apps/web/package.json` deps + test script.** Add `"tw-animate-css": "^1.4.0"` to `devDependencies` (it is `@import`ed in `globals.css` in Task 2 — it MUST be installed before any build in Task 12, so it goes here in Task 1, not later). Add `"test": "vitest run"` to `scripts`. (Other test deps live at root.)

- [ ] **Step 4: Create `vitest.config.ts` (root)** — Vitest 4 projects (node + jsdom):

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        // Pure logic packages — fast, no DOM.
        test: {
          name: "node",
          environment: "node",
          include: [
            "packages/core/**/*.test.ts",
            "packages/catalog/**/*.test.ts",
            "packages/db/**/*.test.ts",
            "packages/ai/**/*.test.ts",
            "packages/contracts/**/*.test.ts",
          ],
        },
      },
      {
        // Components — jsdom + React.
        plugins: [react()],
        test: {
          name: "jsdom",
          environment: "jsdom",
          globals: true,
          setupFiles: ["./vitest.setup.ts"],
          include: ["packages/ui/**/*.test.{ts,tsx}", "apps/web/**/*.test.{ts,tsx}"],
        },
      },
    ],
  },
});
```

- [ ] **Step 5: Create `vitest.setup.ts` (root)** — jest-dom + Radix-required jsdom polyfills:

```ts
import "@testing-library/jest-dom/vitest";

import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => cleanup());

// Radix primitives (Dialog/Sheet/Select) touch APIs jsdom lacks.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn();
}
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
}
// Radix Presence waits for exit animations before unmounting; jsdom never fires
// animationend. Zero out all animation/transition durations + stub WAAPI so the
// Sheet/Dialog close tests (queryByRole('dialog') == null after close) don't hang.
if (!Element.prototype.animate) {
  Element.prototype.animate = vi.fn(() => ({
    finished: Promise.resolve(),
    cancel: vi.fn(),
    finish: vi.fn(),
  })) as unknown as typeof Element.prototype.animate;
}
const style = document.createElement("style");
style.textContent =
  "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important;}";
document.head.appendChild(style);
```

- [ ] **Step 6: Install** — `pnpm install` (updates lockfile + node_modules).

Run: `pnpm install`
Expected: completes; lockfile updated with the new packages.

- [ ] **Step 7: Smoke the harness** — create a throwaway `packages/ui/src/__smoke__.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

test("jsdom + react render works", () => {
  render(<button>hi</button>);
  expect(screen.getByRole("button", { name: "hi" })).toBeInTheDocument();
});
```

Run: `pnpm vitest run packages/ui/src/__smoke__.test.tsx`
Expected: PASS. Then **delete** the smoke file: `rm packages/ui/src/__smoke__.test.tsx`.

- [ ] **Step 8: Confirm engine test still runs (node project intact)**

Run: `pnpm vitest run packages/core`
Expected: existing `engine.test.ts` PASS under the `node` project.

- [ ] **Step 9: Commit**

```bash
git add vitest.config.ts vitest.setup.ts package.json packages/ui/package.json apps/web/package.json pnpm-lock.yaml
git commit -m "test(i3): add jsdom vitest projects harness + ui/test deps"
```

---

## Task 2: Tailwind v4 brand-token wiring (preset + globals + fonts)

**Files:**

- Modify: `packages/config/tailwind-preset.ts`, `apps/web/src/app/globals.css`
- Create: `apps/web/src/app/fonts.ts`
- Test: `packages/config` has no test runner wired; assert the preset SoT via a colocated test run under the **node** project is out of scope (config isn't in include globs). Instead validate the preset by importing it in `globals` review + a one-off type/Node check in Step 4.

- [ ] **Step 1: Replace `packages/config/tailwind-preset.ts`** with the typed token SoT, sourced from brand JSON:

```ts
// Apogee design tokens — the typed single source of truth (Venew Dynamics).
// Tailwind v4 is CSS-first: apps/web/src/app/globals.css mirrors these values in
// its @theme block. JS/TS consumers (charts, canvas, tests) import from here so
// brand values live in exactly one place. Sourced from brand/color/apogee-colors.json.
import colors from "../../brand/color/apogee-colors.json";

export const apogeeTheme = {
  name: "Apogee",
  company: "Venew Dynamics",
  tagline: "Every event has a peak.",
  colors: {
    violet: colors.violet,
    gold: colors.gold,
    coral: colors.coral,
    slate: colors.slate,
    semantic: colors.semantic,
    theme: colors.theme, // { light, dark } semantic tokens
  },
  gradients: colors.gradients,
  fonts: {
    display: "var(--apg-font-display), Georgia, 'Times New Roman', serif",
    sans: "var(--apg-font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
    mono: "var(--apg-font-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
  radius: {
    xs: "4px",
    sm: "8px",
    md: "12px",
    lg: "16px",
    xl: "24px",
    "2xl": "32px",
    full: "9999px",
  },
} as const;

export type ApogeeTheme = typeof apogeeTheme;
```

> **/autoplan correction:** the earlier draft also exported a v3-style `apogeePreset` (`{ theme: { extend: { colors, backgroundImage } } }`). **Dropped** — Tailwind v4 is CSS-first and nothing in this stack loads a JS preset, so it was dead code that could mislead W13 (whitelabel themes) into building on a non-functional pattern. `apogeeTheme` (the typed token SoT) is the only export; the `@theme` block in `globals.css` is the actual utility generator.

- [ ] **Step 2: Verify the JSON import resolves** (tsconfig has `resolveJsonModule: true`).

Run: `pnpm --filter @venue/config exec tsc --noEmit -p tsconfig.json` _(if config has no tsconfig, skip; typecheck happens repo-wide later)_. If `@venue/config` has no `tsconfig.json`, instead rely on the repo `pnpm typecheck` in Task 12. Note: the relative `../../brand/...` import is fine because `packages/config` sits two levels under repo root.

- [ ] **Step 3: Create `apps/web/src/app/fonts.ts`** (next/font — variables the @theme picks up):

```ts
import { Inter, JetBrains_Mono, Playfair_Display } from "next/font/google";

export const display = Playfair_Display({
  subsets: ["latin", "latin-ext"], // latin-ext = Romanian ș/ț
  weight: ["400", "500", "600", "700"],
  variable: "--apg-font-display",
  display: "swap",
});

export const sans = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--apg-font-sans",
  display: "swap",
});

export const mono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
  variable: "--apg-font-mono",
  display: "swap",
});
```

- [ ] **Step 4: Rewrite `apps/web/src/app/globals.css`** — Tailwind v4 import + animate utils + `@theme` token map + `--apg-*` runtime vars (light + dark) + shadcn bridge + base. (Values mirror `apogeeTheme`.)

```css
@import "tailwindcss";
@import "tw-animate-css";

/* Dark is the default app theme; this enables `dark:` variants when .dark is set. */
@custom-variant dark (&:where(.dark, .dark *));

/* ---------------------------------------------------------------------------
   Apogee runtime tokens (light default + .dark). Mirrors brand/color/*.css.
   --------------------------------------------------------------------------- */
:root {
  --apg-violet-300: #9c8ff4;
  --apg-violet-500: #5b4be6;
  --apg-violet-600: #4c3cd0;
  --apg-gold-400: #ffc15e;
  --apg-gold-700: #a8650a;
  --apg-coral-500: #ff6b6b;
  --apg-slate-50: #f6f7fb;
  --apg-slate-200: #d4d8e6;
  --apg-slate-300: #aeb4cc;
  --apg-slate-500: #5a6488;
  --apg-slate-700: #2b3358;
  --apg-slate-850: #161c3a;
  --apg-ink-950: #0b1020;
  --apg-success: #1fa971;
  --apg-warning: #e8a33d;
  --apg-error: #e5484d;

  /* semantic (light) */
  --apg-bg: #ffffff;
  --apg-surface: #ffffff;
  --apg-surface-muted: #f6f7fb;
  --apg-fg: #0b1020;
  --apg-fg-muted: #5a6488;
  --apg-border: #d4d8e6;
  --apg-brand: #5b4be6;
  --apg-brand-strong: #4c3cd0;
  --apg-accent: #ffc15e;
  --apg-ring: #5b4be6;
  --apg-on-brand: #ffffff;
  --apg-on-accent: #0b1020;

  --apg-grad-cosmos: linear-gradient(160deg, #0b1020 0%, #2e2470 60%, #4c3cd0 100%);
  --apg-grad-glow: linear-gradient(135deg, #ffc15e 0%, #ff6b6b 100%);

  --radius: 0.75rem; /* 12px — shadcn radius base */
}

:root.dark,
.dark {
  --apg-bg: #0b1020;
  --apg-surface: #161c3a;
  --apg-surface-muted: #1e2547;
  --apg-fg: #f6f7fb;
  --apg-fg-muted: #aeb4cc;
  --apg-border: #2b3358;
  --apg-brand: #7c6cf0;
  --apg-brand-strong: #5b4be6;
  --apg-accent: #ffc15e;
  --apg-ring: #9c8ff4;
  --apg-on-brand: #ffffff;
  --apg-on-accent: #0b1020;
}

/* ---------------------------------------------------------------------------
   @theme — generates Tailwind utilities. Brand utilities + the shadcn bridge.
   shadcn primitives expect: background, foreground, card, popover, primary,
   secondary, muted, accent, destructive, border, input, ring.
   --------------------------------------------------------------------------- */
@theme inline {
  /* fonts (picked up from next/font variables) */
  --font-display: var(--apg-font-display), Georgia, "Times New Roman", serif;
  --font-sans:
    var(--apg-font-sans), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  --font-mono: var(--apg-font-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  /* brand raw + semantic */
  --color-violet-300: var(--apg-violet-300);
  --color-violet-500: var(--apg-violet-500);
  --color-violet-600: var(--apg-violet-600);
  --color-gold-400: var(--apg-gold-400);
  --color-gold-700: var(--apg-gold-700);
  --color-coral-500: var(--apg-coral-500);
  --color-ink: var(--apg-ink-950);
  --color-brand: var(--apg-brand);
  --color-brand-strong: var(--apg-brand-strong);
  --color-accent-gold: var(--apg-accent);
  --color-fg: var(--apg-fg);
  --color-fg-muted: var(--apg-fg-muted);

  /* shadcn semantic bridge → Apogee tokens */
  --color-background: var(--apg-bg);
  --color-foreground: var(--apg-fg);
  --color-card: var(--apg-surface);
  --color-card-foreground: var(--apg-fg);
  --color-popover: var(--apg-surface);
  --color-popover-foreground: var(--apg-fg);
  --color-primary: var(--apg-brand);
  --color-primary-foreground: var(--apg-on-brand);
  --color-secondary: var(--apg-surface-muted);
  --color-secondary-foreground: var(--apg-fg);
  --color-muted: var(--apg-surface-muted);
  --color-muted-foreground: var(--apg-fg-muted);
  --color-accent: var(--apg-surface-muted);
  --color-accent-foreground: var(--apg-fg);
  --color-destructive: var(--apg-error);
  --color-destructive-foreground: #ffffff;
  --color-border: var(--apg-border);
  --color-input: var(--apg-border);
  --color-ring: var(--apg-ring);
  /* on-* foregrounds + raw gold/coral utilities (REQUIRED: button/badge use text-on-accent, bg-accent-gold) */
  --color-on-accent: var(--apg-on-accent);
  --color-on-brand: var(--apg-on-brand);
  --color-coral: var(--apg-coral-500);

  /* radius scale for shadcn rounded-* */
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);

  --background-image-apogee-cosmos: var(--apg-grad-cosmos);
  --background-image-apogee-glow: var(--apg-grad-glow);
}

@layer base {
  * {
    border-color: var(--color-border);
  }
  html {
    height: 100%;
  }
  body {
    min-height: 100%;
    background-color: var(--color-background);
    color: var(--color-foreground);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
  }
  /* Visible keyboard focus everywhere. */
  :focus-visible {
    outline: 2px solid var(--apg-ring);
    outline-offset: 2px;
  }
}

/* Legacy chip used by concierge-client (kept until W06 rebrands it). */
.chip {
  border: 1px solid var(--apg-border);
  border-radius: 9999px;
  padding: 0.25rem 0.75rem;
  font-size: 0.75rem;
}
.chip:hover {
  background: var(--apg-surface-muted);
}
```

- [ ] **Step 5: Commit**

```bash
git add packages/config/tailwind-preset.ts apps/web/src/app/fonts.ts apps/web/src/app/globals.css
git commit -m "feat(i3): wire Apogee tokens into Tailwind v4 @theme + next/font"
```

---

## Task 3: `cn` test + `components.json`

**Files:**

- Create: `packages/ui/components.json`, `packages/ui/src/cn.test.ts`

- [ ] **Step 1: Write the failing test** `packages/ui/src/cn.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { cn } from "./cn";

describe("cn", () => {
  it("merges class strings", () => {
    expect(cn("a", "b")).toBe("a b");
  });
  it("drops falsy values", () => {
    expect(cn("a", false, undefined, null, "b")).toBe("a b");
  });
  it("resolves conflicting tailwind classes (last wins)", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
    expect(cn("text-sm text-left", "text-lg")).toBe("text-left text-lg");
  });
  it("supports conditional object syntax", () => {
    expect(cn("base", { active: true, hidden: false })).toBe("base active");
  });
});
```

- [ ] **Step 2: Run — expect PASS** (`cn` already exists and is correct).

Run: `pnpm vitest run packages/ui/src/cn.test.ts`
Expected: PASS (4 tests). This locks the contract for every primitive that uses `cn`.

- [ ] **Step 3: Create `packages/ui/components.json`** (shadcn config — documents the setup; we author primitives manually):

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "../../apps/web/src/app/globals.css",
    "baseColor": "slate",
    "cssVariables": true,
    "prefix": ""
  },
  "iconLibrary": "lucide",
  "aliases": {
    "components": "@venue/ui/components",
    "ui": "@venue/ui/components/ui",
    "utils": "@venue/ui/cn",
    "lib": "@venue/ui"
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add packages/ui/components.json packages/ui/src/cn.test.ts
git commit -m "test(i3): lock cn behavior; add shadcn components.json"
```

---

## Task 4: Button primitive (TDD)

**Files:**

- Create: `packages/ui/src/components/ui/button.tsx`, `packages/ui/src/components/ui/button.test.tsx`
- Modify: `packages/ui/src/index.ts`

- [ ] **Step 1: Write the failing test** `button.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import { Button, buttonVariants } from "./button";

test("renders the destructive variant class", () => {
  render(<Button variant="destructive">Delete</Button>);
  expect(screen.getByRole("button", { name: "Delete" }).className).toContain("bg-destructive");
});

test("is disabled when the disabled prop is passed and ignores clicks", async () => {
  const onClick = vi.fn();
  render(
    <Button disabled onClick={onClick}>
      Nope
    </Button>,
  );
  const btn = screen.getByRole("button", { name: "Nope" });
  expect(btn).toBeDisabled();
  await userEvent.click(btn);
  expect(onClick).not.toHaveBeenCalled();
});

test("calls onClick when enabled", async () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Go</Button>);
  await userEvent.click(screen.getByRole("button", { name: "Go" }));
  expect(onClick).toHaveBeenCalledTimes(1);
});

test("buttonVariants exposes size + variant classes", () => {
  expect(buttonVariants({ variant: "outline", size: "sm" })).toContain("border");
});
```

- [ ] **Step 2: Run — expect FAIL** (`./button` not found).

Run: `pnpm vitest run packages/ui/src/components/ui/button.test.tsx`
Expected: FAIL — cannot resolve `./button`.

- [ ] **Step 3: Implement** `packages/ui/src/components/ui/button.tsx` (shadcn new-york, React 19):

```tsx
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "../../cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-brand-strong",
        destructive: "bg-destructive text-destructive-foreground hover:opacity-90",
        outline: "border border-border bg-transparent hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:opacity-90",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
```

> **Brand note (/autoplan):** there is **no gold `accent` Button variant**. The brand reserves Gold for _one sparing apex moment per view_, so codifying a gold button variant would invite overuse. Gold stays available as the deliberate `bg-accent-gold` utility (defined in `@theme`) for the single apex CTA a page author chooses. `bg-accent`/`text-accent-foreground` here are shadcn's **neutral** accent (muted surface), NOT gold — a known naming trap; see the `packages/ui/README.md` cheatsheet (Task 14) which calls it out for consuming lanes. `bg-brand-strong`, `text-primary-foreground` resolve via the `@theme` tokens from Task 2.

- [ ] **Step 4: Export from `packages/ui/src/index.ts`** — add `export * from "./components/ui/button";`

- [ ] **Step 5: Run — expect PASS**

Run: `pnpm vitest run packages/ui/src/components/ui/button.test.tsx`
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add packages/ui/src/components/ui/button.tsx packages/ui/src/components/ui/button.test.tsx packages/ui/src/index.ts
git commit -m "feat(i3): Button primitive (themed shadcn) + tests"
```

---

## Task 5: Dialog primitive (TDD)

**Files:**

- Create: `packages/ui/src/components/ui/dialog.tsx`, `dialog.test.tsx`
- Modify: `packages/ui/src/index.ts`

- [ ] **Step 1: Write the failing test** `dialog.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Dialog, DialogContent, DialogTitle } from "./dialog";

test("renders children when open=true", () => {
  render(
    <Dialog open>
      <DialogContent>
        <DialogTitle>Hello</DialogTitle>
        <p>Body copy</p>
      </DialogContent>
    </Dialog>,
  );
  expect(screen.getByText("Body copy")).toBeInTheDocument();
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

test("does not render content when open=false", () => {
  render(
    <Dialog open={false}>
      <DialogContent>
        <DialogTitle>Hidden</DialogTitle>
        <p>Should not show</p>
      </DialogContent>
    </Dialog>,
  );
  expect(screen.queryByText("Should not show")).not.toBeInTheDocument();
});
```

- [ ] **Step 2: Run — expect FAIL** (`./dialog` not found).

Run: `pnpm vitest run packages/ui/src/components/ui/dialog.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement** `dialog.tsx`:

```tsx
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import * as React from "react";

import { cn } from "../../cn";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/60",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "border-border bg-card text-card-foreground data-[state=open]:animate-in data-[state=closed]:animate-out fixed top-1/2 left-1/2 z-50 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg border p-6 shadow-lg duration-200",
        className,
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close
        className="focus-visible:ring-ring absolute top-4 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:outline-none"
        aria-label="Close"
      >
        <X className="size-4" />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5 text-left", className)} {...props} />;
}
function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex justify-end gap-2", className)} {...props} />;
}

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg leading-none font-semibold tracking-tight", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-muted-foreground text-sm", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
```

- [ ] **Step 4: Export** — add `export * from "./components/ui/dialog";` to `index.ts`.

- [ ] **Step 5: Run — expect PASS**

Run: `pnpm vitest run packages/ui/src/components/ui/dialog.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add packages/ui/src/components/ui/dialog.tsx packages/ui/src/components/ui/dialog.test.tsx packages/ui/src/index.ts
git commit -m "feat(i3): Dialog primitive + open/closed tests"
```

---

## Task 6: Sheet primitive (used by mobile nav)

**Files:**

- Create: `packages/ui/src/components/ui/sheet.tsx`
- Modify: `packages/ui/src/index.ts`
- (Behavioral test happens through AppNav in Task 11; coverage here comes from that.)

- [ ] **Step 1: Implement** `sheet.tsx` (Radix Dialog + side variants):

```tsx
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import * as React from "react";

import { cn } from "../../cn";

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;
const SheetPortal = SheetPrimitive.Portal;

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    ref={ref}
    className={cn(
      "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/60",
      className,
    )}
    {...props}
  />
));
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;

const sheetVariants = cva(
  "fixed z-50 gap-4 bg-card p-6 text-card-foreground shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 border-b border-border data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
        bottom:
          "inset-x-0 bottom-0 border-t border-border data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
        left: "inset-y-0 left-0 h-full w-3/4 max-w-sm border-r border-border data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left",
        right:
          "inset-y-0 right-0 h-full w-3/4 max-w-sm border-l border-border data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
      },
    },
    defaultVariants: { side: "right" },
  },
);

interface SheetContentProps
  extends
    React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content>,
    VariantProps<typeof sheetVariants> {}

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>(({ side = "right", className, children, ...props }, ref) => (
  <SheetPortal>
    <SheetOverlay />
    <SheetPrimitive.Content ref={ref} className={cn(sheetVariants({ side }), className)} {...props}>
      {children}
      <SheetPrimitive.Close
        className="focus-visible:ring-ring absolute top-4 right-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:outline-none"
        aria-label="Close menu"
      >
        <X className="size-5" />
      </SheetPrimitive.Close>
    </SheetPrimitive.Content>
  </SheetPortal>
));
SheetContent.displayName = SheetPrimitive.Content.displayName;

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Title ref={ref} className={cn("text-base font-semibold", className)} {...props} />
));
SheetTitle.displayName = SheetPrimitive.Title.displayName;

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn("text-muted-foreground text-sm", className)}
    {...props}
  />
));
SheetDescription.displayName = SheetPrimitive.Description.displayName;

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetOverlay,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
};
```

- [ ] **Step 2: Export** — add `export * from "./components/ui/sheet";`.

- [ ] **Step 3: Write `sheet.test.tsx`** (covers the `side="left"` variant + `SheetDescription` + open/closed — required for ≥90%, since AppNav only exercises `side="right"`):

```tsx
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./sheet";

test("renders content + description for side=left when open", () => {
  render(
    <Sheet open>
      <SheetContent side="left">
        <SheetTitle>Menu</SheetTitle>
        <SheetDescription>Navigation</SheetDescription>
      </SheetContent>
    </Sheet>,
  );
  expect(screen.getByRole("dialog").className).toContain("left-0");
  expect(screen.getByText("Navigation")).toBeInTheDocument();
});

test("does not render content when closed", () => {
  render(
    <Sheet open={false}>
      <SheetContent side="left">
        <SheetTitle>Menu</SheetTitle>
      </SheetContent>
    </Sheet>,
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
```

Run: `pnpm vitest run packages/ui/src/components/ui/sheet.test.tsx` → PASS (2). Then `pnpm --filter @venue/ui exec tsc --noEmit` → no errors.

- [ ] **Step 4: Commit**

```bash
git add packages/ui/src/components/ui/sheet.tsx packages/ui/src/components/ui/sheet.test.tsx packages/ui/src/index.ts
git commit -m "feat(i3): Sheet primitive (slide-out for mobile nav) + tests"
```

---

## Task 7: Remaining static primitives — Card, Input, Label, Badge, Skeleton

**Files:**

- Create: `card.tsx`, `input.tsx`, `label.tsx`, `badge.tsx`, `skeleton.tsx`
- Create tests: `badge.test.tsx`, `input.test.tsx`
- Modify: `packages/ui/src/index.ts`

- [ ] **Step 1: `card.tsx`**

```tsx
import * as React from "react";

import { cn } from "../../cn";

const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "border-border bg-card text-card-foreground rounded-lg border shadow-sm",
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col gap-1.5 p-6", className)} {...props} />
  ),
);
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("leading-none font-semibold tracking-tight", className)}
      {...props}
    />
  ),
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("text-muted-foreground text-sm", className)} {...props} />
  ),
);
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
  ),
);
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center p-6 pt-0", className)} {...props} />
  ),
);
CardFooter.displayName = "CardFooter";

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
```

- [ ] **Step 2: `input.tsx`**

```tsx
import * as React from "react";

import { cn } from "../../cn";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        "border-input text-foreground placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border bg-transparent px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
```

- [ ] **Step 3: `label.tsx`**

```tsx
import * as LabelPrimitive from "@radix-ui/react-label";
import * as React from "react";

import { cn } from "../../cn";

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      "text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
      className,
    )}
    {...props}
  />
));
Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
```

- [ ] **Step 4: `badge.tsx`**

```tsx
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "../../cn";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        // "Estimate"/consumption flags are semantically a WARNING (amber), not Gold.
        // The brand uses Gold only for the apex moment, never as a status fill.
        warning: "border-transparent bg-[var(--apg-warning)] text-on-accent",
        destructive: "border-transparent bg-destructive text-destructive-foreground",
        success: "border-transparent bg-[var(--apg-success)] text-white",
        outline: "border-border text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
```

- [ ] **Step 5: `skeleton.tsx`**

```tsx
import * as React from "react";

import { cn } from "../../cn";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("bg-muted animate-pulse rounded-md", className)}
      aria-hidden="true"
      {...props}
    />
  );
}

export { Skeleton };
```

- [ ] **Step 6: Tests** `badge.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Badge } from "./badge";

test("renders text and the warning (estimate) variant uses the amber token", () => {
  render(<Badge variant="warning">Estimate</Badge>);
  expect(screen.getByText("Estimate").className).toContain("apg-warning");
});

test("defaults to the primary variant", () => {
  render(<Badge>New</Badge>);
  expect(screen.getByText("New").className).toContain("bg-primary");
});
```

`input.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import { Input } from "./input";

test("accepts typing and reflects the value", async () => {
  render(<Input aria-label="name" />);
  const input = screen.getByLabelText("name");
  await userEvent.type(input, "Mamaia");
  expect(input).toHaveValue("Mamaia");
});

test("is disabled when disabled prop set", () => {
  render(<Input aria-label="x" disabled />);
  expect(screen.getByLabelText("x")).toBeDisabled();
});
```

`card.test.tsx` (covers all 6 sub-components — required for ≥90%, not deferred):

```tsx
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

test("renders all card sub-components with content", () => {
  render(
    <Card>
      <CardHeader>
        <CardTitle>Plan</CardTitle>
        <CardDescription>Your class plan</CardDescription>
      </CardHeader>
      <CardContent>Body</CardContent>
      <CardFooter>Footer</CardFooter>
    </Card>,
  );
  for (const t of ["Plan", "Your class plan", "Body", "Footer"]) {
    expect(screen.getByText(t)).toBeInTheDocument();
  }
});
```

`label.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Label } from "./label";

test("associates with a control via htmlFor", () => {
  render(
    <>
      <Label htmlFor="email">Email</Label>
      <input id="email" />
    </>,
  );
  expect(screen.getByText("Email")).toHaveAttribute("for", "email");
});
```

`skeleton.test.tsx`:

```tsx
import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import { Skeleton } from "./skeleton";

test("is decorative (aria-hidden) and animated", () => {
  const { container } = render(<Skeleton className="h-4 w-20" />);
  const el = container.firstChild as HTMLElement;
  expect(el).toHaveAttribute("aria-hidden", "true");
  expect(el.className).toContain("animate-pulse");
});
```

- [ ] **Step 7: Export all** — add to `index.ts`:

```ts
export * from "./components/ui/badge";
export * from "./components/ui/card";
export * from "./components/ui/input";
export * from "./components/ui/label";
export * from "./components/ui/skeleton";
```

- [ ] **Step 8: Run — expect PASS**

Run: `pnpm vitest run packages/ui/src/components/ui/{badge,input,card,label,skeleton}.test.tsx`
Expected: PASS (badge 2, input 2, card 1, label 1, skeleton 1 = 7 tests).

- [ ] **Step 9: Commit**

```bash
git add packages/ui/src/components/ui/{card,input,label,badge,skeleton}.tsx packages/ui/src/components/ui/{badge,input,card,label,skeleton}.test.tsx packages/ui/src/index.ts
git commit -m "feat(i3): Card/Input/Label/Badge/Skeleton primitives + tests"
```

---

## Task 8: Select + Tabs primitives (interactive Radix)

**Files:**

- Create: `select.tsx`, `tabs.tsx`, `select.test.tsx`, `tabs.test.tsx`
- Modify: `packages/ui/src/index.ts`

- [ ] **Step 1: `select.tsx`**

```tsx
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import * as React from "react";

import { cn } from "../../cn";

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      "border-input focus-visible:ring-ring flex h-10 w-full items-center justify-between rounded-md border bg-transparent px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="size-4 opacity-50" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      position={position}
      className={cn(
        "border-border bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out relative z-50 min-w-[8rem] overflow-hidden rounded-md border shadow-md",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "focus:bg-accent focus:text-accent-foreground relative flex w-full cursor-default items-center rounded-sm py-1.5 pr-2 pl-8 text-sm outline-none select-none data-[disabled]:opacity-50",
      className,
    )}
    {...props}
  >
    <span className="absolute left-2 flex size-4 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="size-4" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

export { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue };
```

- [ ] **Step 2: `tabs.tsx`**

```tsx
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";

import { cn } from "../../cn";

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "bg-muted text-muted-foreground inline-flex h-10 items-center justify-center rounded-md p-1",
      className,
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "ring-offset-background focus-visible:ring-ring data-[state=active]:bg-card data-[state=active]:text-foreground inline-flex items-center justify-center rounded-sm px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-all focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50 data-[state=active]:shadow",
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "focus-visible:ring-ring mt-2 focus-visible:ring-2 focus-visible:outline-none",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsContent, TabsList, TabsTrigger };
```

- [ ] **Step 3: `tabs.test.tsx`** (behavioral — switches panels):

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

test("shows the active panel and switches on click", async () => {
  render(
    <Tabs defaultValue="a">
      <TabsList>
        <TabsTrigger value="a">A</TabsTrigger>
        <TabsTrigger value="b">B</TabsTrigger>
      </TabsList>
      <TabsContent value="a">Panel A</TabsContent>
      <TabsContent value="b">Panel B</TabsContent>
    </Tabs>,
  );
  expect(screen.getByText("Panel A")).toBeInTheDocument();
  expect(screen.queryByText("Panel B")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("tab", { name: "B" }));
  expect(screen.getByText("Panel B")).toBeInTheDocument();
});
```

- [ ] **Step 4: `select.test.tsx`** (mount + trigger value renders; full open relies on portal/pointer polyfills):

```tsx
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

test("renders the trigger with placeholder", () => {
  render(
    <Select>
      <SelectTrigger aria-label="tier">
        <SelectValue placeholder="Choose tier" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="base">Base</SelectItem>
        <SelectItem value="vip">VIP</SelectItem>
      </SelectContent>
    </Select>,
  );
  expect(screen.getByLabelText("tier")).toBeInTheDocument();
  expect(screen.getByText("Choose tier")).toBeInTheDocument();
});

test("renders the selected value when controlled", () => {
  render(
    <Select value="vip" onValueChange={() => {}}>
      <SelectTrigger aria-label="tier">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="base">Base</SelectItem>
        <SelectItem value="vip">VIP</SelectItem>
      </SelectContent>
    </Select>,
  );
  expect(screen.getByLabelText("tier")).toHaveTextContent("VIP");
});
```

- [ ] **Step 5: Export** — add `select` + `tabs` to `index.ts`.

- [ ] **Step 6: Run — expect PASS**

Run: `pnpm vitest run packages/ui/src/components/ui/tabs.test.tsx packages/ui/src/components/ui/select.test.tsx`
Expected: PASS (4 tests). If Select open-state needs more polyfills, the two tests above avoid opening the listbox to stay deterministic.

- [ ] **Step 7: Commit**

```bash
git add packages/ui/src/components/ui/{select,tabs}.tsx packages/ui/src/components/ui/{select,tabs}.test.tsx packages/ui/src/index.ts
git commit -m "feat(i3): Select + Tabs primitives + tests"
```

---

## Task 9: Sonner toaster primitive

**Files:**

- Create: `packages/ui/src/components/ui/sonner.tsx`
- Modify: `packages/ui/src/index.ts`

- [ ] **Step 1: Implement** `sonner.tsx` — **no `next-themes`** (light body → hardcode `theme="light"`; the nav is the only dark island):

```tsx
"use client";

import { Toaster as SonnerToaster, type ToasterProps } from "sonner";

function Toaster(props: ToasterProps) {
  return (
    <SonnerToaster
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-card group-[.toaster]:text-card-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
export { toast } from "sonner";
```

- [ ] **Step 2: Export** — add `export * from "./components/ui/sonner";` to `index.ts`.

- [ ] **Step 3: Typecheck**

Run: `pnpm --filter @venue/ui exec tsc --noEmit`
Expected: no errors. (`Toaster` render is exercised via the layout smoke test in Task 12; a direct render test is optional since it has no branching logic.)

- [ ] **Step 4: Commit**

```bash
git add packages/ui/src/components/ui/sonner.tsx packages/ui/src/index.ts
git commit -m "feat(i3): Sonner Toaster (dark-themed, no next-themes dep)"
```

---

## Task 10: `class-plan-summary` regression test

**Files:**

- Create: `packages/ui/src/class-plan-summary.test.tsx`

This existing component is in the coverage scope (`packages/ui/src/**`). Lock its behavior.

- [ ] **Step 1: Write test** using a real `BookingSummary` fixture (shape from `@venue/contracts`):

```tsx
import type { BookingSummary } from "@venue/contracts";
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { ClassPlanSummary } from "./class-plan-summary";

const money = (bani: number) => ({ bani, ron: bani / 100, eur: Math.round(bani / 100 / 5) });

const summary: BookingSummary = {
  lines: [
    {
      sku: "PKG-EXPERT",
      label: "Expert package",
      qty: 150,
      unit: "per_graduate",
      unitPrice: money(100000),
      lineTotal: money(15000000),
      appliedRules: [],
    },
  ],
  subtotal: money(15000000),
  total: money(15000000),
  vat: money(2603305),
  perGraduate: money(100000),
};

test("renders each line label, qty, and RON total", () => {
  render(<ClassPlanSummary summary={summary} locale="en" />);
  expect(screen.getByText("Expert package")).toBeInTheDocument();
  expect(screen.getByText("×150")).toBeInTheDocument();
  expect(screen.getByText(/150,000 RON/)).toBeInTheDocument();
  expect(screen.getByText(/Total \(VAT incl\.\)/)).toBeInTheDocument();
});

test("renders RO label + per-graduate line with ro-RO number formatting", () => {
  render(<ClassPlanSummary summary={summary} locale="ro" />);
  expect(screen.getByText(/Total \(TVA inclus\)/)).toBeInTheDocument();
  // ro-RO groups with a period: 150.000
  expect(screen.getByText(/150\.000 RON \/ absolvent/)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run — expect PASS**

Run: `pnpm vitest run packages/ui/src/class-plan-summary.test.tsx`
Expected: PASS (2 tests). If the `ro-RO` grouping char differs in the node ICU build, assert with a regex tolerant of `.`/non-breaking space — adjust the expectation to the actual `Intl.NumberFormat("ro-RO").format(150000)` output (verify in Step 3 if it fails).

- [ ] **Step 3 (only if Step 2 fails): confirm the ICU output**

Run: `pnpm exec node -e "console.log(new Intl.NumberFormat('ro-RO').format(150000))"`
Then set the regex to match the printed string exactly.

- [ ] **Step 4: Commit**

```bash
git add packages/ui/src/class-plan-summary.test.tsx
git commit -m "test(i3): regression test for ClassPlanSummary EN/RO formatting"
```

---

## Task 11: App-switcher nav — config, brand mark, links, locale toggle, AppNav (TDD)

**Files:**

- Create: `apps/web/src/nav.config.ts`, `apps/web/src/components/nav/{brand-mark,nav-links,locale-toggle,app-nav}.tsx`
- Create: `apps/web/public/brand/apogee-logo-horizontal-inverse.svg` (copied)
- Create tests: `nav-links.test.tsx`, `locale-toggle.test.tsx`, `app-nav.test.tsx`

- [ ] **Step 1: Copy the inverse logo for the dark nav**

```bash
mkdir -p apps/web/public/brand
cp brand/logo/apogee-logo-horizontal-inverse.svg apps/web/public/brand/apogee-logo-horizontal-inverse.svg
```

- [ ] **Step 2: `apps/web/src/nav.config.ts`** — the typed app-switcher list (matches the master plan: App / Admin / Concierge / Plan + Landing):

```ts
export interface NavItem {
  href: string;
  label: string;
  /** active when the pathname starts with this (falls back to href) */
  match?: string;
  exact?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/concierge", label: "Concierge" },
  { href: "/admin", label: "Admin" },
  { href: "/order/demo", label: "Class Plan", match: "/order" },
  { href: "/", label: "Landing", exact: true },
];

export function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.match ?? item.href);
}
```

- [ ] **Step 3: `brand-mark.tsx`** (logo → home):

```tsx
import Link from "next/link";

export function BrandMark() {
  return (
    <Link
      href="/"
      className="focus-visible:ring-ring flex items-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
      aria-label="Apogee — home"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/apogee-logo-horizontal-inverse.svg"
        alt="Apogee — by Venew Dynamics"
        className="h-7 w-auto"
        width={140}
        height={28}
      />
    </Link>
  );
}
```

- [ ] **Step 4: `nav-links.tsx`** (client; active highlighting; reused desktop + mobile):

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@venue/ui";

import { isActive, NAV_ITEMS } from "@/nav.config";

export function NavLinks({
  orientation = "horizontal",
  onNavigate,
}: {
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
}) {
  const pathname = usePathname() ?? "/";
  return (
    <ul
      className={cn(
        "flex gap-1",
        orientation === "vertical" ? "flex-col" : "flex-row items-center",
      )}
    >
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                // The nav is a dark Ink island in both shell variants, so active/hover
                // use white-alpha (visible on Ink) — NOT bg-secondary, which is
                // surface-muted (~1.3:1 on Ink = invisible + WCAG fail).
                "focus-visible:ring-ring block rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors focus-visible:ring-2 focus-visible:outline-none",
                active
                  ? "bg-white/10 font-semibold text-white"
                  : "hover:bg-white/5 hover:text-white",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
```

- [ ] **Step 5: `locale-toggle.tsx`** (client; cookie + refresh):

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import type { Locale } from "@venue/contracts";
import { cn } from "@venue/ui";

const LOCALES: { code: Locale; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ro", label: "RO" },
];

export function LocaleToggle({ currentLocale }: { currentLocale: Locale }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function setLocale(code: Locale) {
    if (code === currentLocale) return;
    document.cookie = `locale=${code}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <div
      className="inline-flex items-center rounded-md border border-white/15 p-0.5"
      role="group"
      aria-label="Language"
    >
      {LOCALES.map(({ code, label }) => {
        const active = code === currentLocale;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            disabled={isPending}
            aria-pressed={active}
            className={cn(
              // disabled:opacity-50 gives feedback during the router.refresh() transition.
              "focus-visible:ring-ring rounded px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50",
              active ? "bg-primary text-white" : "text-white/70 hover:text-white",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 6: `app-nav.tsx`** (client; brand + desktop links + locale + mobile Sheet):

```tsx
"use client";

import { Menu } from "lucide-react";
import { useState } from "react";

import type { Locale } from "@venue/contracts";
import { Button, Sheet, SheetContent, SheetTitle, SheetTrigger } from "@venue/ui";

import { BrandMark } from "./brand-mark";
import { LocaleToggle } from "./locale-toggle";
import { NavLinks } from "./nav-links";

export function AppNav({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  return (
    {/* `dark` scopes the Apogee dark tokens to the nav subtree → dark Ink chrome over a light body. */}
    <header className="dark sticky top-0 z-40 border-b border-border bg-background/80 text-foreground backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandMark />
          <div className="hidden md:block">
            <NavLinks />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <LocaleToggle currentLocale={locale} />

          {/* Mobile menu */}
          <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              {/* `dark` so the portaled sheet (rendered in the light body) is dark like the nav. */}
              <SheetContent side="right" className="dark bg-background text-foreground">
                <SheetTitle>Menu</SheetTitle>
                <div className="mt-6">
                  <NavLinks orientation="vertical" onNavigate={() => setOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>
    </header>
  );
}
```

- [ ] **Step 7: Write `nav-links.test.tsx`** (mock `next/navigation`):

```tsx
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

// vi.hoisted so the mock fn exists when the hoisted vi.mock factory runs (avoids TDZ).
const usePathname = vi.hoisted(() => vi.fn(() => "/concierge"));
vi.mock("next/navigation", () => ({ usePathname }));

import { NavLinks } from "./nav-links";

beforeEach(() => usePathname.mockReturnValue("/concierge"));

test("renders all four app-switcher links", () => {
  render(<NavLinks />);
  for (const label of ["Concierge", "Admin", "Class Plan", "Landing"]) {
    expect(screen.getByRole("link", { name: label })).toBeInTheDocument();
  }
});

test("marks the active route with aria-current=page", () => {
  render(<NavLinks />);
  expect(screen.getByRole("link", { name: "Concierge" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Admin" })).not.toHaveAttribute("aria-current");
});

test("Class Plan is active on any /order/* path", () => {
  usePathname.mockReturnValue("/order/demo");
  render(<NavLinks />);
  expect(screen.getByRole("link", { name: "Class Plan" })).toHaveAttribute("aria-current", "page");
});
```

- [ ] **Step 8: Write `locale-toggle.test.tsx`** (mock router; assert cookie + refresh):

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

// vi.hoisted so `refresh` exists when the hoisted vi.mock factory runs (avoids TDZ).
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

import { LocaleToggle } from "./locale-toggle";

afterEach(() => {
  refresh.mockClear();
  document.cookie = "locale=; path=/; max-age=0";
});

test("renders EN and RO options with EN pressed", () => {
  render(<LocaleToggle currentLocale="en" />);
  expect(screen.getByRole("button", { name: "EN" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "RO" })).toHaveAttribute("aria-pressed", "false");
});

test("clicking RO writes the locale cookie and refreshes", async () => {
  render(<LocaleToggle currentLocale="en" />);
  await userEvent.click(screen.getByRole("button", { name: "RO" }));
  expect(document.cookie).toContain("locale=ro");
  expect(refresh).toHaveBeenCalledTimes(1);
});

test("clicking the already-active locale does nothing", async () => {
  render(<LocaleToggle currentLocale="en" />);
  await userEvent.click(screen.getByRole("button", { name: "EN" }));
  expect(refresh).not.toHaveBeenCalled();
});
```

- [ ] **Step 9: Write `app-nav.test.tsx`** (the headline behavioral test — links + mobile Sheet open/close + locale present):

```tsx
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { AppNav } from "./app-nav";

test("renders the brand mark and the four app-switcher links (desktop)", () => {
  render(<AppNav locale="en" />);
  expect(screen.getByRole("link", { name: /Apogee/i })).toBeInTheDocument();
  // desktop list is in the DOM (hidden by CSS only)
  for (const label of ["Concierge", "Admin", "Class Plan", "Landing"]) {
    expect(screen.getAllByRole("link", { name: label }).length).toBeGreaterThanOrEqual(1);
  }
});

test("renders the EN/RO locale toggle", () => {
  render(<AppNav locale="en" />);
  expect(screen.getByRole("button", { name: "EN" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "RO" })).toBeInTheDocument();
});

test("hamburger opens the mobile Sheet and the close button dismisses it", async () => {
  const user = userEvent.setup();
  render(<AppNav locale="en" />);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Open menu" }));
  const dialog = await screen.findByRole("dialog");
  expect(dialog).toBeInTheDocument();
  // the sheet contains the nav links
  expect(within(dialog).getByRole("link", { name: "Concierge" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Close menu" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
```

- [ ] **Step 10: Run all nav tests — implement to green**

Run: `pnpm vitest run apps/web/src/components/nav`
Expected: PASS (all). If the Sheet close button name clashes (Radix renders both the explicit "Close menu" and a default), assert with `getAllByRole("button", { name: "Close menu" })[0]`. If the desktop+mobile duplicate the links making `getByRole` ambiguous, the test already uses `getAllByRole` for link counts and `within(dialog)` for the sheet.

- [ ] **Step 11: Commit**

```bash
git add apps/web/src/nav.config.ts apps/web/src/components/nav apps/web/public/brand
git commit -m "feat(i3): app-switcher AppNav (links, active state, locale toggle, mobile Sheet) + tests"
```

---

## Task 12: App shell + layout (fonts, metadata, favicon, Toaster, light body + dark nav)

**Files:**

- Create: `apps/web/src/components/shell/app-shell.tsx`, `app-shell.test.tsx`
- Create (copy): `apps/web/src/app/icon.svg`, `apps/web/src/app/apple-icon.png`, `apps/web/src/app/favicon.ico`, `apps/web/public/{site.webmanifest,favicon-192.png,favicon-512.png,icon-maskable-512.png,apogee-og.png}`
- Modify: `apps/web/src/app/layout.tsx`

- [ ] **Step 1: `app-shell.tsx`** — skip link + nav + `#main-content` + toaster:

```tsx
import type { Locale } from "@venue/contracts";
import { Toaster } from "@venue/ui";
import type { ReactNode } from "react";

import { AppNav } from "@/components/nav/app-nav";

export function AppShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="bg-primary text-primary-foreground sr-only rounded-md px-4 py-2 focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50"
      >
        Skip to content
      </a>
      <AppNav locale={locale} />
      <div id="main-content">{children}</div>
      <Toaster />
    </>
  );
}
```

> Note: layout uses a `<div id="main-content">` (not `<main>`) because each route already renders its own `<main>` — avoids invalid nested `<main>`.

- [ ] **Step 2: `app-shell.test.tsx`**

```tsx
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { AppShell } from "./app-shell";

test("renders a skip link, the nav, and the children region", () => {
  render(
    <AppShell locale="en">
      <p>page body</p>
    </AppShell>,
  );
  expect(screen.getByRole("link", { name: /skip to content/i })).toHaveAttribute(
    "href",
    "#main-content",
  );
  expect(screen.getByText("page body")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Apogee/i })).toBeInTheDocument();
});
```

- [ ] **Step 3: Copy favicon/app-icon assets**

```bash
cp brand/favicon/favicon.svg apps/web/src/app/icon.svg
cp brand/favicon/apple-touch-icon.png apps/web/src/app/apple-icon.png
cp brand/favicon/favicon.ico apps/web/src/app/favicon.ico
cp brand/favicon/site.webmanifest apps/web/public/site.webmanifest
cp brand/favicon/favicon-192.png apps/web/public/favicon-192.png
cp brand/favicon/favicon-512.png apps/web/public/favicon-512.png
cp brand/favicon/icon-maskable-512.png apps/web/public/icon-maskable-512.png
cp brand/social/apogee-og.png apps/web/public/apogee-og.png
```

- [ ] **Step 4: Rewrite `apps/web/src/app/layout.tsx`** — fonts on `<html>` (light body; no `dark` class), metadata/favicon/OG, `viewport.themeColor`, `<AppShell>` inside `NextIntlClientProvider`:

```tsx
import "./globals.css";

import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import type { Locale } from "@venue/contracts";

import { AppShell } from "@/components/shell/app-shell";

import { display, mono, sans } from "./fonts";

export const metadata: Metadata = {
  title: {
    default: "Apogee — the event experience platform",
    template: "%s · Apogee",
  },
  description:
    "Apogee plans any event in a single conversation — the right package, honest math, a clear itemized plan. By Venew Dynamics.",
  applicationName: "Apogee",
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Apogee — every event has a peak",
    description: "Plan any event in one conversation. By Venew Dynamics.",
    siteName: "Apogee",
    type: "website",
    images: [{ url: "/apogee-og.png", width: 1200, height: 630, alt: "Apogee" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1020",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = (await getLocale()) as Locale;
  const messages = await getMessages();
  return (
    {/* No `dark` on <html>: body stays light so legacy pages remain legible; the nav scopes its own dark. */}
    <html lang={locale} className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <NextIntlClientProvider messages={messages}>
          <AppShell locale={locale}>{children}</AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 5: Run shell test — expect PASS**

Run: `pnpm vitest run apps/web/src/components/shell`
Expected: PASS.

- [ ] **Step 6: Build the app (catches font/metadata/SSR + token wiring errors)**

Run: `pnpm --filter @venue/web build`
Expected: build succeeds; `/`, `/concierge`, `/admin`, `/order/[id]` compile.

- [ ] **Step 7: Manual route smoke (light body + dark nav renders every route without breakage)**

Run: `pnpm --filter @venue/web dev` then visit `/`, `/concierge`, `/admin`, `/order/demo`. Confirm: **dark Ink nav over a light body** on every page (legacy zinc text + white cards stay legible — no dark-on-dark), brand mark shows, active link highlights (white-alpha, visible on Ink), locale toggle flips EN↔RO (concierge/admin strings change) with a pending state, mobile Sheet opens/closes at a narrow width and is itself dark, skip link appears on Tab, favicon shows. Stop the server. _(If `/qa` skill is available, run `/qa` on these routes instead for evidence.)_

- [ ] **Step 8: Commit**

```bash
git add apps/web/src/components/shell apps/web/src/app/layout.tsx apps/web/src/app/icon.svg apps/web/src/app/apple-icon.png apps/web/src/app/favicon.ico apps/web/public
git commit -m "feat(i3): branded dark app shell + layout (fonts, metadata, favicon, Toaster)"
```

---

## Task 13: ESLint import boundaries (errors, not warnings)

**Files:**

- Modify: `packages/config/eslint.base.mjs`, `eslint.config.mjs` (root)

- [ ] **Step 1: Add boundary blocks to `packages/config/eslint.base.mjs`** — append before the closing `]`:

```js
  // ---- Architecture import boundaries (errors, mirror .context/ownership.md) ----
  {
    files: ["packages/ui/**/*.{ts,tsx}"],
    rules: {
      // ui is presentational: no DB, no AI, and no pricing engine/catalog
      // (money math lives in @venue/core only; ui renders from BookingSummary).
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@venue/db",
            "@venue/db/*",
            "@venue/ai",
            "@venue/ai/*",
            "@venue/core",
            "@venue/core/*",
            "@venue/catalog",
            "@venue/catalog/*",
          ],
        },
      ],
    },
  },
  {
    files: ["packages/ai/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["@venue/web", "@venue/web/*", "apps/*", "../../apps/*"] },
      ],
    },
  },
  {
    // The pure engine + catalog must not reach DB/AI/UI or upward into apps.
    files: ["packages/core/**/*.{ts,tsx}", "packages/catalog/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@venue/db",
            "@venue/db/*",
            "@venue/ai",
            "@venue/ai/*",
            "@venue/ui",
            "@venue/ui/*",
            "@venue/web",
            "@venue/web/*",
          ],
        },
      ],
    },
  },
```

- [ ] **Step 2: Remove the now-duplicated weaker block from root `eslint.config.mjs`** — delete this object (its `"warn"` would otherwise override `base`'s `"error"` for the same files):

```js
  {
    // Architecture boundary: the PURE engine + catalog must not reach DB/AI/UI/apps.
    // (Apps are the composition root and may import anything.)
    files: ["packages/core/**/*.ts", "packages/catalog/**/*.ts"],
    rules: {
      "no-restricted-imports": ["warn", { patterns: ["@venue/db", "@venue/ai", "@venue/ui"] }],
    },
  },
```

- [ ] **Step 3: Negative test — prove the boundary errors**

```bash
printf '%s\n' 'import "@venue/db";' > packages/ui/src/__boundary_probe__.ts
# Assert severity === 2 (error), not 1 (warn). Plain `eslint || echo` fires on
# warnings too, so check the JSON severity explicitly.
pnpm exec eslint --format json packages/ui/src/__boundary_probe__.ts \
  | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8"));const s=d[0]?.messages?.[0]?.severity;console.log(s===2?"PASS: error severity":"FAIL: severity="+s);process.exit(s===2?0:1)'
rm packages/ui/src/__boundary_probe__.ts
```

Expected: `PASS: error severity` (severity 2). If it prints `FAIL: severity=1`, the root `eslint.config.mjs` `warn` block was not removed (Step 2) and is overriding `base`'s `error` — fix Step 2.

- [ ] **Step 4: Full lint stays green on real code**

Run: `pnpm lint`
Expected: no new errors from real files (UI/ai/core/catalog don't currently make forbidden imports).

- [ ] **Step 5: Commit**

```bash
git add packages/config/eslint.base.mjs eslint.config.mjs
git commit -m "feat(i3): enforce ui↛db/ai, ai↛apps, core↛upward import boundaries (errors)"
```

---

## Task 14: Coverage, verify, contract-changes note

**Files:**

- Modify: `.context/contract-changes.md` (append note for I7 + integrator)

- [ ] **Step 1: Append the integrator note to `.context/contract-changes.md`** (create the file if absent):

```markdown
## I3 (Design System) — MUST-READ for I7 + integrator (not a contracts change)

**⚠️ Owned-seam touch (acknowledged, not "just additive").** The master plan lists
the **vitest config under I7's exclusive ownership**. I3 nevertheless creates a root
`vitest.config.ts`, because I3's own Definition of Done (jsdom component tests +
≥90% coverage) is impossible without a jsdom test runner, and I7 has not landed.
This is the same class of reconciled touchpoint as the lockfile/`.env.example`:
I3 **seeds** the shared harness; **I7 owns the canonical version** and supersedes it
at integration. There is no file on `main` today, so I3 is green standalone.

**I7, when you land, do this:** replace/extend root `vitest.config.ts` with your
canonical harness (coverage gate, e2e/evals projects), but **preserve the `jsdom`
project** below (include globs `packages/ui/**`, `apps/web/**`, `@vitejs/plugin-react`,
`setupFiles: ['./vitest.setup.ts']`) or every I3 component test stops running. Keep
`vitest.setup.ts` (jest-dom + Radix jsdom polyfills + animation reset) as-is or fold
it into your setup.

- New deps (lockfile touched, as the master plan anticipates): packages/ui adds
  @radix-ui/react-{dialog,label,select,slot,tabs}, class-variance-authority,
  lucide-react, sonner; apps/web adds `tw-animate-css`; root devDeps add
  @testing-library/{react,jest-dom,user-event}, @vitejs/plugin-react, jsdom.
- Root `eslint.config.mjs`: I3 removed the duplicate `core/catalog` `warn` boundary
  block (now enforced as `error` in `packages/config/eslint.base.mjs`). One-line
  deletion — flag for anyone else touching the root eslint config.
- No `packages/contracts` change. `Locale` reused as-is.
```

- [ ] **Step 2: (done in Task 1)** — `tw-animate-css` was added to `apps/web/package.json` in Task 1 Step 3 so the build is never broken between Tasks 2–12. Nothing to do here; just confirm it's present: `grep tw-animate-css apps/web/package.json`.

- [ ] **Step 2b: Create `packages/ui/README.md`** — a token cheatsheet so the other 7 consuming lanes go zero→themed-page fast and avoid the known footguns (highest-ROI DX add per /autoplan). Keep it ~30 lines:

```markdown
# @venue/ui — Apogee design system

Import everything from the barrel: `import { Button, Card, cn } from "@venue/ui";`
Do **NOT** run `shadcn init` / `shadcn add` in `apps/web` — primitives live here; add new ones here.

## Token cheatsheet (Tailwind v4 utilities, themed by `apps/web/src/app/globals.css`)

| Utility                                    | Resolves to                          | Use for                                       |
| ------------------------------------------ | ------------------------------------ | --------------------------------------------- |
| `bg-background` / `text-foreground`        | Apogee bg / fg (theme-aware)         | page surfaces + body text                     |
| `bg-card` `text-card-foreground`           | surface                              | **component surfaces — never raw `bg-white`** |
| `bg-primary` `text-primary-foreground`     | Violet brand                         | primary actions                               |
| `bg-secondary` / `bg-muted`                | muted surface                        | chips, inactive states                        |
| `bg-accent` `text-accent-foreground`       | **neutral muted surface — NOT gold** | ghost/outline hovers                          |
| `bg-accent-gold` `text-on-accent`          | **Gold**                             | the ONE apex moment per view (use sparingly)  |
| `text-fg-muted` / `text-muted-foreground`  | secondary text                       | captions, meta                                |
| `border-border`                            | theme border                         | dividers, card borders                        |
| `font-display` / `font-sans` / `font-mono` | Playfair / Inter / JetBrains Mono    | headlines / UI / prices                       |

**Footgun:** `accent` ≠ gold. shadcn's `accent` token is a neutral surface; Apogee Gold is `accent-gold`.
**Money/data:** use `font-mono` + `tabular-nums`. RO strings run ~30% longer — reserve width.
```

- [ ] **Step 3: Full coverage on the owned scope — must be ≥90% REAL**

Run:

```bash
pnpm exec vitest run --coverage \
  --coverage.include='packages/ui/src/**' \
  --coverage.include='apps/web/src/components/**' \
  --coverage.exclude='**/*.test.{ts,tsx}'
```

Expected: statements/branches/functions/lines ≥90% on `packages/ui/src/**` and `apps/web/src/components/{nav,shell}/**`. Card/Label/Skeleton/Sheet are now tested **upfront** (Tasks 6–7), so the gate should pass without afterthought patching. If a CVA branch is still under (e.g., a Button `size`), add one focused real assertion — never filler.

- [ ] **Step 4: `pnpm verify` green end-to-end**

Run: `pnpm verify`
Expected: `typecheck` + `lint` + `test` all pass (node engine test + all jsdom component tests).

- [ ] **Step 5: Commit**

```bash
git add .context/contract-changes.md packages/ui/README.md apps/web/package.json pnpm-lock.yaml
git commit -m "docs(i3): @venue/ui token cheatsheet; note vitest/deps for I7 integration"
```

---

## Task 15: Ship

- [ ] **Step 1: Confirm only owned files changed**

Run: `git diff --stat origin/main...HEAD`
Expected: changes confined to `packages/ui/**`, `packages/config/**`, `apps/web/src/app/{layout.tsx,globals.css,fonts.ts,icon.svg,apple-icon.png,favicon.ico}`, `apps/web/src/components/{nav,shell}/**`, `apps/web/src/nav.config.ts`, `apps/web/public/**`, `apps/web/package.json`, root `package.json` + `pnpm-lock.yaml`, `vitest.config.ts`, `vitest.setup.ts`, `eslint.config.mjs`, `.context/contract-changes.md`, `docs/superpowers/specs/i3-plan.md`. No edits to contracts/core/catalog/ai/db, middleware/env, (marketing)/(admin)/(class) page bodies, or other components folders.

- [ ] **Step 2: `/ship`** — open a PR to `main`.

Title: `feat(I3): Apogee design system — shadcn/ui + theme + app shell + navbar`
Body must include: the rubric tie-in (**Pitch 10% + Solution & Innovation 20%** — product feels real and cohesive from the first screen); the list of new deps + the lockfile touch; the **I7 heads-up** (root `vitest.config.ts` + `vitest.setup.ts` are additive infra to reconcile); the dark-shell decision note; and the coverage number from Task 14 Step 3.

---

## Self-Review (against the I3 spec)

**1. Spec coverage:**

- shadcn init in `packages/ui` + 11 primitives exported → Tasks 3–10 (Button, Card, Dialog, Input, Label, Select, Badge, Tabs, Sheet, Skeleton, Sonner). ✓
- Brand tokens brand→preset→CSS vars→pages; next/font with the right variable names → Task 2. ✓
- `<AppNav>`: brand mark + 4 app-switcher links (Concierge `/concierge`, Admin `/admin`, Class Plan `/order/demo`, Landing `/`), EN/RO toggle, mobile Sheet, active highlight → Task 11. ✓
- `layout.tsx`: AppNav + children + Toaster, metadata + favicon, light body + dark nav chrome, NextIntlClientProvider preserved → Task 12. ✓
- ESLint boundaries (ui↛db/ai, ai↛apps, core↛upward) as **errors** → Task 13. ✓
- A11y: skip link, focus-visible rings, AA contrast (Apogee tokens are WCAG-verified per `colors.md`), aria-labels on hamburger + Sheet close → Tasks 2, 11, 12. ✓
- Tests required by spec: AppNav 4 links, Sheet open/close, locale EN/RO + fires change, Button variant/disabled/onClick, Dialog open/closed, cn merge/conflict → Tasks 3,4,5,11. ✓ Behavior asserted, no snapshots, no `expect(true)`. ✓
- ≥90% REAL coverage on `packages/ui` + `nav`/`shell` → Task 14. ✓
- DoD routes render in shell; `pnpm verify` green; PR open → Tasks 12, 14, 15. ✓

**2. Placeholder scan:** every code step contains full code; no "TBD"/"add error handling"/"similar to Task N". ✓ (The two conditional steps — Task 10 Step 3, Task 11 Step 10 — give exact fallback commands, not vague directions.)

**3. Type consistency:** `Locale` from `@venue/contracts` used in `LocaleToggle`, `AppNav`, `AppShell`, `layout`. `NAV_ITEMS`/`isActive` defined in `nav.config.ts` and imported by `nav-links.tsx` + the nav test. `cn` imported via relative `../../cn` inside `packages/ui` primitives and via `@venue/ui` in app components. `buttonVariants`/`badgeVariants` exported where tests reference them. shadcn token names in `globals.css @theme` (`--color-primary`, `--color-border`, `--color-ring`, etc.) match the utility classes used in every primitive. ✓

**Risks called out for /autoplan:** (a) dark-first body vs light body + dark nav; (b) putting the root `vitest.config.ts` here vs waiting for I7 (chose: add it, flag it — I3 can't hit ≥90% without it); (c) Tailwind v4 `@theme` mechanism vs a JS-loaded preset (chose: `@theme` is the generator, `tailwind-preset.ts` is the typed SoT); (d) editing root `eslint.config.mjs` to remove the duplicate weaker boundary block (minimal, in-deliverable).

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/specs/i3-plan.md`. Per the I3 workflow, the next step is `/autoplan docs/superpowers/specs/i3-plan.md`, then TDD execution task-by-task keeping `pnpm verify` green, then `/ship`.

---

# GSTACK REVIEW REPORT — /autoplan (CEO · Design · Eng · DX)

**Mode:** SELECTIVE EXPANSION · auto-decided via the 6 principles. **Dual voices:** Claude subagent (Sonnet, independent) per phase. **Codex: UNAVAILABLE all phases** — 4 concurrent `codex exec` processes raced the shared OAuth refresh token and all failed `refresh_token_reused`/`token_expired` (preflight had passed). Degradation matrix = **[subagent-only]** for CEO/Design/Eng/DX. Single critical findings from the lone voice are flagged regardless.

## Phase consensus tables (single-voice; Codex = N/A)

```
CEO — Claude subagent: 9 findings (2 critical, 3 high, 4 medium)
  1. Right problem/scope?        Claude: mostly — scope right, 1 over-reach   Codex: N/A   → CONFIRMED (single)
  2. Premises stated/sound?      Claude: 3 premises pre-decided (dark, vitest, eslint)        → DISAGREE w/ plan → gate
  3. Parallel-safety (I7 seam)?  Claude: vitest.config.ts violates I7 ownership               → CONFIRMED → gate/flag
  4. 6-month regret?             Claude: dark-first breaks demo (Working-demo 25%)            → CONFIRMED → gate
  5. Alternatives explored?      Claude: 4 decisions pre-embedded, review "theater"           → addressed (now real fork)
  6. Boundary completeness?      Claude: ui boundary misses core/catalog                      → FIXED
```

```
DESIGN — Claude subagent: 3 critical, ~6 high, ~6 medium
  1. Info hierarchy (nav)?       Claude: Admin/Landing shouldn't be peers; "Class Plan" opaque → DEFER (brief fixes IA)
  2. Interaction states?         Claude: nav active/hover dark-on-dark invisible; toggle pending → FIXED
  3. Dark-first breakage?        Claude: legacy pages fail WCAG on Ink ("no breakage" dishonest) → CONFIRMED → gate
  4. Brand fidelity?             Claude: Gold-as-variant violates "one apex per view"; Estimate=warning → FIXED
  5. Ambiguities?                Claude: logo min-size, z-index, skip-link landmark, .chip global → DEFER (minor)
```

```
ENG — Claude subagent: 2 critical, 7 high, ~6 medium
  1. Tailwind v4 @theme works?   Claude: @theme inline OK (shadcn pattern); missing --color-on-accent → FIXED (token added; inline kept)
  2. Vitest projects run both?   Claude: shape OK; pnpm --filter ui runs all projects (minor)    → EXAMINED-fine
  3. Radix in jsdom?             Claude: Sheet close may hang (no WAAPI/anim reset)              → FIXED (setup)
  4. Locale toggle correct?      Claude: works (i18n uses cookies()=dynamic); don't add static export → EXAMINED-fine (noted)
  5. eslint precedence?          Claude: base error IS overridden by root warn → removal required; probe weak → FIXED
  6. Test hoisting/deps?         Claude: vi.mock TDZ; tw-animate-css ordering breaks build       → FIXED
  7. Coverage ≥90% realistic?    Claude: no — Card/Sheet/Skeleton/Label untested                 → FIXED (upfront)
```

```
DX — Claude subagent: 3 high, ~4 medium, 1 N/A
  1. Time-to-themed-page <5min?  Claude: yes if a token cheatsheet exists                        → FIXED (README)
  2. Export ergonomics?          Claude: barrel fine; tree-shaking non-issue (correct)           → EXAMINED-fine
  3. Token discoverability?      Claude: bg-accent≠gold trap, bg-card vs bg-white unclear         → FIXED (README)
  4. shadcn-init footgun?        Claude: not documented for consuming lanes                       → FIXED (README + note)
  5. components.json aliases?    Claude: subpaths not in exports → mislead                        → DEFER (README says barrel-only)
```

## Cross-phase theme (2+ phases, high-confidence)

**Dark-first shell breaks the legacy pages.** Flagged independently by **CEO** (regret scenario: the headline concierge demo renders as a dark/white hybrid that loses the top-weighted rubric rows) **and Design** (landing/concierge/admin use `text-zinc-500/600` + `bg-zinc-900` CTAs → ~2.9–3.8:1 on Ink, WCAG-AA fail; "renders without breakage" is true only for framework-correctness, false for design). → **Gate decision below.**

## Decision Audit Trail

| #   | Phase   | Decision                                                       | Class              | Principle | Rationale                                                                  |
| --- | ------- | -------------------------------------------------------------- | ------------------ | --------- | -------------------------------------------------------------------------- |
| 1   | Eng     | Move `tw-animate-css` dep to Task 1                            | Mechanical         | P5        | `@import` in globals.css (Task 2) must resolve before the Task 12 build    |
| 2   | Eng     | Add `--color-on-accent/-on-brand/-coral` to `@theme`           | Mechanical         | P1        | `text-on-accent`/`bg-accent-gold` generate nothing without the tokens      |
| 3   | Eng     | jsdom WAAPI stub + animation-reset in setup                    | Mechanical         | P1        | Radix Presence waits for exit anim; jsdom never fires it → close-test hang |
| 4   | Eng     | `vi.hoisted` in nav-links/locale-toggle tests                  | Mechanical         | P5        | hoisted `vi.mock` factory referencing a `const` hits TDZ                   |
| 5   | Eng     | eslint probe asserts `severity===2`                            | Mechanical         | P1        | `eslint \|\| echo` fires on warnings too; must prove `error`               |
| 6   | Eng+CEO | Card/Label/Skeleton/Sheet tests **upfront**                    | Taste→completeness | P1        | ≥90% impossible deferring to a Task 14 patch                               |
| 7   | CEO     | Add `@venue/core`/`catalog` to `ui` forbidden imports          | Mechanical         | P1        | ui is presentational; money math is core-only                              |
| 8   | CEO     | Drop dead `apogeePreset` (keep `apogeeTheme`)                  | Pragmatic          | P4        | v4 loads no JS preset; false contract for W13                              |
| 9   | Design  | Nav active/hover → white-alpha (not `bg-secondary`)            | Mechanical         | P1/a11y   | surface-muted on Ink ≈1.3:1 = invisible + WCAG fail                        |
| 10  | Design  | Remove gold Button variant; Badge `accent`→`warning`           | Taste→brand        | P1/P5     | brand reserves Gold for one apex moment; Estimate is a warning             |
| 11  | Design  | Locale toggle `disabled:opacity-50` while pending              | Mechanical         | P5        | sub-100ms no-feedback → double-click confusion                             |
| 12  | DX      | Add `packages/ui/README.md` token cheatsheet                   | Taste→completeness | P1        | 7 lanes guess token names; documents `bg-accent`≠gold + no-shadcn-init     |
| 13  | CEO+Eng | Reframe root `vitest.config.ts` as an I7-owned seam I3 _seeds_ | Taste              | P6        | I3 can't meet its DoD without jsdom; integrator reconciles                 |
| 14  | Eng     | Keep `@theme inline` (examined)                                | Mechanical         | P5        | it is the official shadcn-v4 dark-mode pattern; correct as-is              |
| 15  | Eng     | Keep removal of root eslint `warn` block (examined)            | Mechanical         | P1        | confirmed: base `error` is otherwise overridden by the later root `warn`   |

## NOT in scope (deferred, with rationale)

- **Legacy page rebrand** (landing/concierge/admin to dark or Apogee) → owned by **I5 / W06 / W10**. I3 only adds the shell above them.
- **Nav IA refinement** — conditional "Class Plan" link (real order vs `/order/demo`), demoting Admin/Landing → the 4 links are fixed by the I3 brief; refine when sessions/orders exist (W06/W10).
- **Violet-600-on-light AAA upgrade** — brand's own theme map uses Violet-500 (AA, passes); the AAA nicety is deferred.
- **Storybook / token-viewer / design-shotgun** — gold-plating for an overnight foundation lane.
- **Full EN/RO nav-label translation** — i18n message coverage is a later lane; nav labels are local constants now (the locale _toggle_ is the I3 deliverable).
- `packages/contracts`, `core/catalog/ai/db`, `middleware.ts`/`env.ts` — untouched (other lanes own them).

## OPEN DECISIONS (final gate)

**① USER CHALLENGE — Shell theme.** The I3 brief says layout "applies the dark Ink background class." Both CEO and Design (independently) say a full `<html class="dark">` body breaks the legacy light pages (WCAG-AA fail on Ink, near-invisible CTAs) and risks the demo's top-weighted rubric rows.

- **Recommendation (change from brief):** **light body + dark Ink nav chrome** now; wire full dark-theme tokens so flipping the body to dark is a one-line change once I5/W06/W10 rebrand their pages. The nav is branded-dark immediately; legacy pages stay legible.
- **Default (brief as written):** keep `<html class="dark">` full-dark; accept that legacy pages look broken until their owner-lanes rebrand (may not be the same build window).

**② TASTE — root `vitest.config.ts` (I7 seam).** I3 must seed the jsdom harness to meet its own ≥90%/component-test DoD; I7 owns the canonical config and reconciles at merge (strengthened note in `.context/contract-changes.md`).

- **Recommendation:** keep + flag (already done). Alternative: block I3 testing until I7 lands (rejected — defeats the parallel build).
