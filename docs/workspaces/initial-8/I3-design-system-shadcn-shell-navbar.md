# I3 — Design System: shadcn/ui + theme + app shell + navbar

> **Initial 8 (independent — run now).** · **Depends on:** `main` only · **Independent of:** the other 7.
> Wires the Apogee brand tokens into shadcn/ui, builds the root app shell, and delivers the app-switcher navbar so every later UI lane inherits a production-grade, branded foundation.

## README

**Context.** The Apogee brand kit lives in `brand/` (Ink `#0B1020`, Violet `#5B4BE6`, Gold `#FFC15E`, Coral `#FF6B6B`; Playfair Display / Inter / JetBrains Mono; tokens, fonts, favicon, a Tailwind preset). `packages/ui` and `packages/config` are thin stubs today; `apps/web/src/app/layout.tsx` is an unstyled NextIntl shell; `packages/config/tailwind-preset.ts` holds a placeholder. This lane sets up the shared design system (shadcn/ui themed with brand tokens), the app shell (root layout), and the branded app-switcher navbar the product requires. It is fully self-contained. I5 (landing) is deliberately self-contained and does NOT import `packages/ui`, so I3 and I5 do not collide.

**Goal.** A production-grade shadcn/ui design system themed with Apogee brand tokens, plus a branded app shell with an app-switcher navbar (App / Admin / Concierge / Plan), so the app feels real and every later UI lane builds on a solid, consistent foundation.

**Scope (you own these, exclusively):**

- `packages/ui/**` — `components.json`, shadcn primitives, `src/cn.ts`, `src/index.ts`
- `packages/config/**` — `tailwind-preset.ts` (wired to brand tokens), `eslint.base.mjs` (import-boundary rules)
- `apps/web/src/app/layout.tsx` — root layout (shell, metadata, favicon)
- `apps/web/src/app/globals.css` — CSS custom properties for brand tokens + base styles
- `apps/web/src/components/nav/**` — `<AppNav>` + sub-components
- `apps/web/src/components/shell/**` — `<AppShell>` wrapper if needed
- App icon / favicon wiring from `brand/favicon/`

**Out of scope / do NOT touch:** page bodies (`(marketing)/**` is I5; `(admin)/**` and `(class)/**` are later waves), `packages/contracts` (frozen — do not edit), `middleware.ts` + `env.ts` (I6 owns them), any other `components/` subfolders (`chat`, `admin`, `toca`), `packages/db`, `packages/ai`, `packages/core`.

**Deliverables.**

1. **shadcn/ui init** in `packages/ui` — `components.json` configured for the monorepo path; base primitives installed and exported: `Button`, `Card`, `Dialog`, `Input`, `Label`, `Select`, `Badge`, `Tabs`, `Sheet`, `Skeleton`, `Sonner` toaster.
2. **Brand tokens** wired end-to-end: `brand/color/` tokens imported into `packages/config/tailwind-preset.ts` as a real Tailwind v4 theme preset; CSS custom properties (`--color-ink`, `--color-violet`, `--color-gold`, `--color-coral`, etc.) declared in `apps/web/src/app/globals.css`; `next/font` loading Playfair Display, Inter, and JetBrains Mono with the correct CSS variable names so the Tailwind preset picks them up.
3. **`<AppNav>`** — branded mark (Apogee wordmark/logo from `brand/logo/`) + an app-switcher with four links: Concierge (`/concierge`), Admin (`/admin`), Class Plan (`/order/demo`), and Landing (`/`); an EN / RO locale toggle that calls next-intl's `setLocale` (or `useLocale`-based routing); a responsive `Sheet` slide-out menu on mobile (hamburger → Sheet with all links); active-link highlighting. This is the "app button" the master plan describes.
4. **`layout.tsx`** — renders `<AppNav>` + `{children}` + `<Toaster>`; sets `metadata` (title, description, OpenGraph) and wires `<link rel="icon">` from `brand/favicon/`; applies the dark Ink background class; preserves the existing `NextIntlClientProvider` wrapper.
5. **Shared eslint import-boundary rules** in `packages/config/eslint.base.mjs` — enforce: `packages/ui` may not import `packages/db` or `packages/ai`; `packages/ai` may not import `apps/`; `packages/core` has no upward imports; violations are lint errors not warnings. Mirrors the ownership table in `.context/ownership.md`.
6. **Accessibility baseline** — a visible skip-to-content link before `<AppNav>`; all interactive nav elements keyboard-navigable with visible focus rings (`:focus-visible`); WCAG-AA contrast ratios for Ink background + Violet / Gold text; `aria-label` on the hamburger toggle and Sheet close button.

**Definition of done.** shadcn/ui initialised and all 11 primitives export from `packages/ui`; brand tokens flow from `brand/color/` through the Tailwind preset to CSS vars to rendered pages; the navbar renders all four app-switcher links, the locale toggle works, the mobile Sheet opens and closes; every existing route (`/`, `/concierge`, `/admin`, `/order/[id]`) renders inside the shell without breakage; import boundaries enforced by eslint; >=90% REAL coverage on `packages/ui` and `apps/web/src/components/nav` + `shell`; `pnpm verify` green; PR open. Independent of the other 7.

**Rubric tie-in.** Pitch 10% + Solution & Innovation 20% (the product feels real and cohesive from the first screen).

**Key references.** `brand/README.md`, `brand/brand-guidelines.md`, `brand/color/`, `brand/typography/`, `brand/favicon/`, `brand/logo/`; `DESIGN.md`; `TODOS.md` Tier 1 (shadcn init) + Tier 2 (import boundaries); `docs/workspaces/00-MASTER-PLAN.md` §REVISION (locked stack: shadcn/ui in `packages/ui`); current `apps/web/src/app/layout.tsx`, `apps/web/src/app/globals.css`, `packages/config/tailwind-preset.ts`, `packages/ui/src/index.ts`, `packages/ui/src/cn.ts`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Design System lane (I3) for the Apogee monorepo — one of 8 INDEPENDENT initial workspaces.
Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md (especially the
"REVISION" + locked-stack section), docs/workspaces/initial-8/I3-design-system-shadcn-shell-navbar.md,
TODOS.md, the current apps/web/src/app/layout.tsx + apps/web/src/app/globals.css +
packages/config/tailwind-preset.ts + packages/ui/src/index.ts + packages/ui/src/cn.ts, and the brand
kit at brand/README.md + brand/brand-guidelines.md + brand/color/ + brand/typography/ + brand/favicon/.

Your job: set up the shared design system and app shell so the product feels real. Deliver:
(1) shadcn/ui init in packages/ui (components.json) + 11 base primitives (Button, Card, Dialog, Input,
Label, Select, Badge, Tabs, Sheet, Skeleton, Sonner toaster), all exported from packages/ui/src/index.ts.
(2) brand tokens from brand/color/ wired into packages/config/tailwind-preset.ts as a real Tailwind v4
theme preset + CSS custom properties in apps/web/src/app/globals.css; next/font for Playfair Display,
Inter, and JetBrains Mono with CSS variable names the preset picks up.
(3) <AppNav> in apps/web/src/components/nav/ — Apogee brand mark + app-switcher (Concierge /concierge,
Admin /admin, Class Plan /order/demo, Landing /) + EN/RO locale toggle (next-intl) + responsive Sheet
slide-out menu on mobile with keyboard accessibility and WCAG-AA contrast.
(4) layout.tsx updated: <AppNav> + {children} + <Toaster>; metadata + favicon from brand/favicon/; Ink
dark background; NextIntlClientProvider preserved.
(5) shared eslint import-boundary rules in packages/config/eslint.base.mjs: ui !-> db/ai, ai !-> apps,
core has no upward imports — lint errors not warnings.
(6) Accessibility: skip-to-content link, visible focus rings, aria-labels on nav controls.

Independence + anti-merge-hell rules:
- Build on main only. Do NOT import another lane's new code (no packages that don't exist on main yet).
- Do NOT edit packages/contracts (use the existing frozen types; keep any new type local to packages/ui
  or packages/config).
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init that regenerates the
  whole app). Add shadcn components to packages/ui following the components.json approach; add deps to
  the relevant package.json files and note them.
- Do NOT touch: packages/core (I4), packages/ai (I2), packages/db (I1), middleware.ts or env.ts (I6),
  (marketing)/** (I5), (admin)/**, (class)/**, components/chat, components/admin, components/toca.
- Money is integer bani; packages/core is the ONLY place prices compute. No money math here.
- I5 (landing) is deliberately self-contained and does NOT import packages/ui — do not change I5 pages.

Testing (REAL, >=90% coverage on packages/ui + apps/web/src/components/nav + shell — no fake tests):
Use @testing-library/react + vitest (jsdom). Assert:
- <AppNav> renders all four app-switcher links (Concierge, Admin, Class Plan, Landing).
- The mobile Sheet opens when the hamburger is clicked and closes on the close button.
- The locale toggle renders EN and RO options and fires the locale change.
- Button: renders correct variant class, is disabled when disabled prop passed, calls onClick.
- Dialog: renders children when open=true, does not render when open=false.
- cn util: merges class strings and resolves conflicts correctly.
Assert behavior and values — not snapshots. No "is defined" or expect(true).

Workflow: (1) read the docs listed above; restate your scope and list every file you will create or
modify; (2) write a focused implementation plan to docs/superpowers/specs/i3-plan.md (shadcn init
approach, token wiring, AppNav structure, eslint rules, test plan); (3) run /autoplan
docs/superpowers/specs/i3-plan.md and apply the approved decisions; (4) TDD — write the component
tests first, then implement to green; keep pnpm verify green throughout; (5) pnpm verify + confirm
coverage >=90% on packages/ui and the nav/shell components; (6) /ship a PR to main with a clear title
and rubric tie-in (Pitch 10% + Solution 20%). You must compile and pass tests with zero dependency on
the other 7 lanes.
```

## Workflow

1. **Orient** — read the docs + current `packages/ui`, `packages/config`, `layout.tsx`, `globals.css`, and the brand kit; restate scope and list every file you will create or modify.
2. **Plan** — `docs/superpowers/specs/i3-plan.md` (shadcn init approach, token wiring, `<AppNav>` structure and states, eslint boundary rules, test plan).
3. **Review** — `/autoplan docs/superpowers/specs/i3-plan.md`; apply approved decisions.
4. **TDD** — write `@testing-library/react` tests first (AppNav links, Sheet open/close, locale toggle, Button/Dialog/cn behavior); implement to green; keep `pnpm verify` green throughout.
5. **Verify** — `pnpm verify`; confirm coverage >=90% (real) on `packages/ui` and `apps/web/src/components/nav` + `shell`; manually confirm every existing route renders inside the shell.
6. **Ship** — `/ship`; PR to `main`. Note any new dep names added to `package.json` files for I6/I8 awareness.
