# W02 — Design System, App Shell & Navbar ★

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I3). This brief's scope is built and on `main`.
> **Evidence:** `packages/ui/src/components/ui/**` (10 shadcn primitives) + `class-plan-summary.tsx`/`cn.ts` (exported from `index.ts`); `apps/web/src/components/nav/**` (app-nav, brand-mark, locale-toggle); `globals.css` Apogee brand tokens.
> **Demo gap:** none. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 0 (run + merge early).** Shared seam (layout). · **Depends on:** W01 · **Blocks:** every UI lane (W06, W07, W10, W17).
> The app shell and navbar are the visual foundation every other lane renders inside; land this early so no page ships without the brand.

## README

**Context.** The Apogee brand kit already exists in `brand/` — Ink `#0B1020`, Violet `#5B4BE6`, Gold `#FFC15E`, Coral `#FF6B6B`; fonts Playfair Display / Inter / JetBrains Mono; design tokens, a Tailwind preset, favicon, and media-kit assets. `apps/web/src/app/layout.tsx` and its top navbar are the shared seam every page renders inside; today the shell is minimal. This lane builds the design system (shadcn primitives themed with brand tokens) and the app shell with the app-switcher navbar the user explicitly asked for: "navbar with an app button that redirects to the app, admin, chat."

**Goal.** Stand up the Apogee design system (shadcn primitives themed with brand tokens) and the app shell with an app-switcher navbar, so every other UI lane renders inside a real, branded, accessible shell.

**Scope (you own these, exclusively):**

- `packages/ui/**` — shadcn init, base primitives, shared component library.
- `packages/config/**` — `tailwind-preset.ts` + new theme token files.
- `apps/web/src/app/layout.tsx` — root layout, metadata, favicon, shell composition.
- `apps/web/src/app/globals.css` — CSS vars, font declarations, base styles.
- `apps/web/src/components/nav/**` — `<AppNav>` and all navigation sub-components.
- `apps/web/src/components/shell/**` — shell wrappers, skip-link, layout chrome.

**Out of scope / do NOT touch:** page bodies (marketing W17, admin W10, concierge W06, order W07), `packages/contracts` (W01 owns it — propose additions via `.context/contract-changes.md`), `apps/web/src/middleware.tsx` (W19), other `components/` subfolders (`chat/`, `admin/`, `toca/`), theme variants per event type (W13 adds those over your base).

**Deliverables.**

1. `packages/ui` initialised with `components.json` (shadcn/ui config, path aliases wired) + base primitives: Button, Card, Dialog, Input, Badge, Tabs, Sheet, Sonner toaster, Skeleton.
2. Brand tokens from `brand/color/` wired into the Tailwind preset (`packages/config`) and exposed as CSS custom properties in `globals.css`; `next/font` loading for Playfair Display, Inter, and JetBrains Mono with variable names mapped to the preset.
3. `<AppNav>` component in `apps/web/src/components/nav/` — brand mark + an app-switcher with four links: Concierge (`/concierge`), Admin (`/admin`), Class Plan (a representative `/order/...` route), Landing (`/`); plus an EN/RO locale toggle and a responsive Sheet-based menu on mobile. This is the "app button" the user requested.
4. `apps/web/src/app/layout.tsx` renders `<AppNav>` + `{children}` + the Sonner toaster, sets `<title>` / `<meta>` / Open Graph metadata, and wires the favicon from `brand/favicon/`. Root element applies the dark Ink theme and font CSS variables.
5. Accessibility: skip-to-content link, visible focus rings on all interactive elements, WCAG-AA contrast verified against brand palette, keyboard-navigable nav (no mouse-trap).

**Definition of done.** `pnpm verify` green; every existing route (`/`, `/concierge`, `/admin`, `/order/[id]`) renders inside the shell without layout breakage; `<AppNav>` is functional and keyboard-navigable on mobile (Sheet) and desktop; brand colours and fonts are accurate; PR open titled `feat(ui): Apogee design system + app shell + navbar`.

**Rubric tie-in.** Pitch 10% + Solution 20% (the product feels real and cohesive; demo judges see a branded, professional shell from the first screenshot).

**Key references.** `brand/README.md`, `brand/brand-guidelines.md`, `brand/color/`, `brand/typography/`, `DESIGN.md`, current `apps/web/src/app/layout.tsx` + `globals.css`, `packages/config/tailwind-preset.ts`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Design System, App Shell & Navbar lane (W02) for the Apogee monorepo. Read, in
order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md,
docs/workspaces/W02-design-system-app-shell-navbar.md, then the current
apps/web/src/app/layout.tsx, apps/web/src/app/globals.css, packages/config/tailwind-preset.ts,
packages/ui/src/*, and the brand kit: brand/README.md, brand/brand-guidelines.md, brand/color/,
brand/typography/. Also read DESIGN.md and the 10x plan section "Surfaces we are building toward"
(the navbar / app-switcher description) in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: build the Apogee design system and the branded app shell with an app-switcher navbar.
Concretely:
- Init shadcn/ui in packages/ui (components.json) and add base primitives: Button, Card, Dialog,
  Input, Badge, Tabs, Sheet, Sonner toaster, Skeleton. Wire path aliases.
- Wire brand tokens from brand/color/ into the Tailwind preset (packages/config) and CSS custom
  properties in globals.css. Load Playfair Display / Inter / JetBrains Mono via next/font, mapped
  to CSS variable names used in the preset.
- Build <AppNav> in apps/web/src/components/nav/ — brand mark + app-switcher links to Concierge
  (/concierge), Admin (/admin), Class Plan (/order/...), Landing (/); EN/RO locale toggle;
  responsive Sheet menu on mobile. This is the explicit "navbar with an app button" the product
  asked for.
- Update apps/web/src/app/layout.tsx to render <AppNav> + {children} + the Sonner toaster, set
  metadata + favicon (from brand/favicon/), apply the dark Ink theme and font vars to the root
  element. The layout must keep existing routes working — do NOT remove or restructure route
  groups.
- Add a skip-to-content link, visible focus rings, and verify WCAG-AA contrast for brand colours.

You own ONLY: packages/ui/**, packages/config/**, apps/web/src/app/layout.tsx,
apps/web/src/app/globals.css, apps/web/src/components/nav/**, apps/web/src/components/shell/**.
Do NOT touch: page bodies (W17 marketing, W10 admin, W06 concierge, W07 order), middleware.tsx
(W19), components/chat/, components/admin/, components/toca/, packages/contracts (FROZEN — propose
any needed additions in .context/contract-changes.md and code against a local type until W01
lands). Do NOT scaffold a new Next.js app or re-run create-next-app; the app already exists.
Money is integer bani; packages/core is the only place prices compute — do not do arithmetic on
money anywhere in this lane.

Workflow:
(1) Orient — read all the docs above; restate your scope and owned dirs in one paragraph.
(2) Plan — write a focused implementation plan to docs/superpowers/specs/w02-plan.md covering:
    shadcn init approach, token-wiring strategy, <AppNav> component tree, layout.tsx changes,
    accessibility checklist.
(3) Review — run /autoplan docs/superpowers/specs/w02-plan.md (auto-decided CEO/Design/Eng/DX
    review); apply approved decisions.
(4) Build — primitives first (packages/ui), then tokens/preset (packages/config), then nav
    component, then layout. Keep pnpm verify green throughout.
(5) Verify — pnpm verify (typecheck + lint); confirm every existing route still renders; run /qa
    on the shell + navbar (mobile Sheet + desktop bar, keyboard nav, colour contrast). Show
    evidence, do not just claim it works.
(6) Ship — run /ship to open a PR to main titled
    "feat(ui): Apogee design system + app shell + navbar". Call out any .context/contract-changes.md
    proposals for the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs in one paragraph; note any brand-token gaps to resolve before building.
2. **Plan** — `docs/superpowers/specs/w02-plan.md` (shadcn init approach, token-wiring, `<AppNav>` component tree, layout changes, accessibility checklist).
3. **Review** — `/autoplan docs/superpowers/specs/w02-plan.md`; apply approved decisions.
4. **Build** — primitives first (`packages/ui`), then tokens/preset (`packages/config`), then `<AppNav>`, then `layout.tsx`; keep `pnpm verify` green throughout.
5. **Verify** — `pnpm verify`; confirm all existing routes render; `/qa` the shell (mobile Sheet, desktop bar, keyboard nav, contrast); show evidence.
6. **Ship** — `/ship`; PR to `main` titled `feat(ui): Apogee design system + app shell + navbar`.
