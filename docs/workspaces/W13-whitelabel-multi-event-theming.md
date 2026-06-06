# W13 — Whitelabel & Multi-Event Theming

> **STATUS — audited 2026-06-06.** ⛔ **CUT from the demo MVP** (backlog; brief retained). The single Apogee brand is themed, but there is no tenant/event-type config or runtime reskin/rescope layer — the app cannot be repointed per vertical. Deferred.
> **Already built:** brand tokens only — `packages/config/tailwind-preset.ts` (`apogeeTheme`, sourced from `brand/color/apogee-colors.json`). No `packages/config/themes`, no `apps/web/src/lib/whitelabel`, no `Tenant`/`eventType` types in contracts.
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F. Revisit post-demo.

> **Wave 2 (parallel).** · **Depends on:** W01 (Tenant/eventType types), W02 (base design system + Tailwind preset) · **Blocks:** nothing.
> A tenant/event-type config + runtime theming layer that reskins and rescopes the app per vertical without forking W02's base design system.

## README

**Context.** The product screenshot calls out "Whitelabel per event type (customizable)." Apogee's positioning is "Every event has a peak" — graduation is the launch vertical, but weddings, proms, and corporate galas are next. The architecture must support one platform, many event verticals and tenants, each with its own visual identity, copy defaults, and catalog scope, without requiring a code fork or W02 edits every time a new vertical is added.

**Goal.** Implement a tenant/event-type config and runtime theming layer that reskins and rescopes the app per vertical using CSS-var overrides layered on top of W02's base Tailwind preset, plus a tenant-resolution mechanism and a working second event-type example to prove multi-event end to end.

**Scope (you own these, exclusively):**

- `packages/config/themes/**` — NEW subdirectory inside the existing `packages/config` package: theme token sets (CSS-var overrides) per event type, layered over W02's base preset.
- `apps/web/src/lib/whitelabel/**` — tenant resolution (subdomain / path segment / env), theme application runtime, catalog-scope mapping.

**Out of scope / do NOT touch:** The base design system, Tailwind preset, `globals.css`, layout, or any component file in `packages/ui/**` or `packages/config/` outside `themes/` — W02 owns those; you ADD theme variants via CSS-var overrides and config files only, never edit W02 files. `packages/contracts` — W01 owns the `Tenant`/`eventType` type; propose any additions via `.context/contract-changes.md` and code against a local type until they land. `packages/catalog` (W04) — you configure which catalog namespace a tenant sees by passing a scope key; you do not author prices or catalog data. `apps/web/src/middleware.ts` — W19 owns it; if your tenant resolver needs early middleware resolution, propose the matcher entry via `.context/contract-changes.md`. DB migrations for tenant rows go in band `0035`–`0039` (allocated to W13 in the master plan).

**Deliverables.**

1. **Tenant/event-type config model** — a TypeScript config object per tenant: `{ tenantId, eventType, themeKey, brandOverrides, localeDefault, enabledFeatures: string[], catalogNamespace }`. Stored in `packages/config/themes/` as static config files (no DB lookup required for theming at render time).
2. **Theme token sets** — per-`themeKey` CSS-var override files in `packages/config/themes/` that layer over W02's base Apogee preset (Ink/Violet/Gold/Coral, Playfair Display/Inter). A graduation theme mirrors the base. The second event-type theme (e.g. `wedding` or `prom`) swaps brand colors, accent font, and copy namespace — no edits to any W02 file.
3. **Tenant resolution runtime** — `apps/web/src/lib/whitelabel/resolve.ts`: reads subdomain (e.g. `wedding.apogee.ro`), path segment (`/w/wedding`), or `NEXT_PUBLIC_TENANT` env var (demo/local override) to return the active `TenantConfig`. Applied in a layout-level Server Component so every route gets it without a client roundtrip.
4. **An example second event type** — a working `wedding` (or `prom`) tenant config + theme token set that renders the app in the alternate palette and scopes catalog to its namespace. Must be demonstrable by switching the `NEXT_PUBLIC_TENANT` env var or visiting a distinct subdomain path.
5. **Documented "add a new event type" path** — a concise inline doc block (or `packages/config/themes/README-add-vertical.md`) describing the 4 steps to configure a new vertical: create a theme token file, create a tenant config entry, add a catalog namespace, register in the resolver.

**Definition of done.** Switching tenant/eventType (via env var or path) reskins the app in the alternate palette and scopes the catalog namespace WITHOUT any change to W02 files or components; the example second vertical renders correctly in the browser; `pnpm verify` green; PR open.

**Rubric tie-in.** Solution 20% (multi-event innovation, the "Every event has a peak" claim made real) + Feasibility 10% (zero-fork vertical expansion path).

**Key references.** Product screenshot (whitelabel per event type); master-plan Part A Apogee positioning ("graduation today; weddings, proms, corporate galas next"); `brand/` directory (base tokens W02 wires); W01's `Tenant` type in `packages/contracts`; master-plan Part D (migration band 0035–0039 allocated to W13).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Whitelabel & Multi-Event Theming lane (W13) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W13-whitelabel-multi-event-theming.md,
packages/contracts/src/index.ts (for Tenant/eventType types), packages/config/ (the existing
Tailwind preset), and the brand/ directory (base design tokens). Then read the 10x plan Part A
Apogee positioning and §0.5 in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: implement a tenant/event-type config and runtime theming layer so the app reskins and
rescopes per vertical without forking W02's design system. Deliver: (1) a TypeScript tenant config
model (themeKey, brandOverrides, localeDefault, enabledFeatures, catalogNamespace) in
packages/config/themes/**; (2) per-themeKey CSS-var override files layered over W02's base preset
— graduation mirrors base, your second event type (wedding or prom) swaps palette + accent font;
(3) a tenant resolution runtime in apps/web/src/lib/whitelabel/resolve.ts reading subdomain / path
segment / NEXT_PUBLIC_TENANT env; (4) a working second event-type demonstrable by env var or path;
(5) a concise inline doc (or README-add-vertical.md) describing the 4 steps to add a new vertical.

You own ONLY: packages/config/themes/** (new subdirectory) and apps/web/src/lib/whitelabel/**. Do
NOT edit any W02 files — packages/ui/**, packages/config/ outside themes/, globals.css, layout.tsx,
or any existing component. You ADD theme variants via CSS-var overrides and config only. Do NOT
touch packages/contracts (W01 owns Tenant/eventType — propose additions in
.context/contract-changes.md and use a local type until they land). Do NOT touch packages/catalog
or packages/core — you pass a catalogNamespace scope key; you do not author prices. Do NOT touch
apps/web/src/middleware.ts — W19 owns it; propose any matcher entry via .context/contract-changes.md.
DB migrations for tenant rows go in band 0035–0039. The app already exists — do NOT scaffold.
Money is integer bani; packages/core is the ONLY place prices compute — nothing numeric in theming.

Workflow: (1) restate your scope and owned dirs in one paragraph; (2) write an implementation plan
to docs/superpowers/specs/w13-plan.md; (3) run /autoplan docs/superpowers/specs/w13-plan.md and
apply approved decisions; (4) implement — theme tokens first, then resolver, then wire into a
layout Server Component; keep pnpm verify green; (5) verify: switching NEXT_PUBLIC_TENANT switches
palette without touching W02; second vertical renders; pnpm verify green; (6) run /ship to open a
PR to main — call out any .context/contract-changes.md proposals for the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs in one paragraph; confirm W02's Tailwind preset structure so you know exactly which CSS vars to override.
2. **Plan** — `docs/superpowers/specs/w13-plan.md` (config model, theme token structure, resolver logic, second event-type demo, add-a-vertical doc).
3. **Review** — `/autoplan docs/superpowers/specs/w13-plan.md`; apply approved decisions.
4. **Build** — theme token files first; then resolver; then wire into layout Server Component; then the second event-type config; `pnpm verify` green throughout.
5. **Verify** — switch `NEXT_PUBLIC_TENANT` or path: alternate palette renders, catalog namespace scoped, no W02 file changed; `pnpm verify` green.
6. **Ship** — `/ship`; PR to `main`; call out any `.context/contract-changes.md` proposals (middleware matcher, Tenant contract additions) for the integrator.
