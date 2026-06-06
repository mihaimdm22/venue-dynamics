# C1 — Landing (Two-Sided Story)

> **Computer B** · **Wave: cross** (story-only; touches no engine, agent, or DB) · **Depends on:** none · **Owns:** `apps/web/src/app/(marketing)/**`.
> The landing currently tells a one-sided buyer story ("plan any event in one conversation"). The product is now **two-sided** (see `docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md`): a supplier authors a catalog from a PDF, a director books from it. The public page has to show **both halves of the loop** so the pitch and the demo agree.

## README

**Context.** The marketing page is a server-composed stack of section components
(`page.tsx` → `Hero`, `About`, `Story`, `Market`, `Everything`, `Team`, `SiteFooter`,
`SiteHeader`) under `apps/web/src/app/(marketing)/`. **No copy is hard-coded in components** —
every user-facing string + datum lives in `content.ts`, keyed by locale (`marketingContent.en` /
`.ro`), and components read `marketingContent[locale]`. App-surface routes live once in
`content.ts`'s `routes` object. The hero already wires three CTAs via `CtaLink`
(`routes.concierge` → `/concierge`, `routes.admin` → `/admin`, `routes.sampleOrder` →
`/order/SGA-7F3K`). The Story/Market sections already render the **real Star Global stats**
(`STORY_STATS_EN`: `15`, `55,000+`, `350,000`, `1,500+`). Tests in
`apps/web/src/app/(marketing)/__tests__/landing.test.tsx` assert per-section headings, the three
CTA hrefs, and EN/RO copy parity.

**Goal.** Update the public landing so it tells the **two-sided story** as one continuous loop:

- **Supply (the new beat):** "Star Global uploads their 2025 offer PDF → Apogee extracts it into a
  **live catalog** → an admin tweaks offers/prices in chat → **deploy**." This is the feasibility
  proof — one offer PDF becomes a priced catalog in an afternoon.
- **Demand (already present, keep + sharpen):** a class director (șef de promoție) books the
  whole promotion by chat; **every price comes from the engine** (the model never invents a
  number).

Keep the page **English-only on screen** — the i18n toggle is cut for the demo (that is C2's job).
**RO copy stays in `content.ts`** (unreferenced but parity-tested) so the i18n structure survives.

**Scope (you own these, exclusively):** everything under `apps/web/src/app/(marketing)/**` —
`content.ts` (copy + the supply beat's strings), the section components in `components/`, `page.tsx`
(section order), `marketing.css` if a new section needs styling, and the section tests in
`__tests__/`.

**Out of scope / do NOT touch:** the engine (`packages/core`), the agents (`packages/ai`,
`api/chat/route.ts`), the DB (`packages/db`, migrations, `loadCatalog`), the catalog
(`packages/catalog`), the admin or concierge route bodies, `packages/contracts` (FROZEN), or any
other lane's files. You **describe** the supply/demand loop in marketing copy; you do not build it
(F1/A1/A2/B1/B2 do). No new numbers — prices are computed only in `packages/core`; reuse the real
Star Global stats already in `content.ts`.

**Deliverables.**

1. **A supply-side section/hero beat** that tells the feasibility story: **"upload one offer PDF →
   live catalog → deploy."** Either a new `Supply` section component (registered in `page.tsx`,
   copy + `routes` in `content.ts`) or a dedicated beat in `Hero`/`About` — your call, but it must
   read as the _author_ half opposite the existing _book_ half. Name the real mechanic concretely:
   a multimodal extraction turns the PDF into `packages`/`items`/`artists` the engine can price,
   and an admin refines it in chat before publishing.
2. **Keep the existing real Star Global stats** (`15` / `55,000+` / `350,000` / `1,500+`) exactly
   as-is in Story + Market — they are the proof points and are assertion-locked by the tests.
3. **Point the primary CTAs at both sides:** `/admin` (author) and `/concierge` (book), plus the
   sample plan `routes.sampleOrder` (`/order/SGA-7F3K`). The hero already does this — keep the
   three hrefs intact and make the _labels/copy_ frame the two-sided choice ("author a catalog" vs
   "book a promotion").
4. **Keep landing tests green** — `apps/web/src/app/(marketing)/__tests__/landing.test.tsx`. When
   you add the supply beat, **add real Testing-Library assertions** for its heading + body (render,
   query what the user sees), and keep the CTA-href and EN/RO-parity tests passing. If you add a RO
   string, add its EN twin so the parity test (`ro.* has matching shape`) stays green.

**Definition of done.** The landing reads as a two-sided product — supply (PDF → live catalog →
deploy) and demand (book by chat, engine-priced) — in EN only; the three CTAs resolve to
`/admin`, `/concierge`, `/order/SGA-7F3K`; the real Star Global stats are intact; new copy is
covered by real component tests; `pnpm verify` green; `pnpm e2e` landing specs
(`e2e/landing.spec.ts`) still pass (every entry link resolves, "Start planning" → `/concierge`);
PR open (not auto-merged).

**Rubric tie-in.** Pitch 10% + Problem/Impact 20% + Feasibility 10%.

**Key references.** Design spec `docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md`
(§1 the loop, §4 lanes, §5 data flow); `00-MASTER-PLAN.md` (the demo narrative); current
`apps/web/src/app/(marketing)/{content.ts,page.tsx,components/*}` and `__tests__/landing.test.tsx`.
Cross-references: **F1** (DB-backed catalog), **A1** (PDF extraction), **A2** (admin authoring
chat) make the supply story real; **B1** (director concierge) + **B2** (`/order` + QR) make the
demand story real — your copy points at their surfaces.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Landing (Two-Sided Story) lane (C1) for the Apogee monorepo. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md (the loop +
lanes), docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/C1-landing-two-sided.md, then the current
apps/web/src/app/(marketing)/content.ts, page.tsx, components/* (hero.tsx, about.tsx, story.tsx,
market.tsx, everything.tsx, site-header.tsx, site-footer.tsx, cta-link.tsx), and the existing tests
apps/web/src/app/(marketing)/__tests__/landing.test.tsx.

Your job: update the PUBLIC LANDING to tell the TWO-SIDED story as one loop — SUPPLY ("Star Global
uploads their 2025 offer PDF -> Apogee extracts it into a LIVE CATALOG -> an admin tweaks offers in
chat -> deploy") AND DEMAND (a class director books the whole promotion by chat; every price comes
from the engine). Keep the page ENGLISH-ONLY on screen (the i18n toggle is cut for the demo; RO copy
STAYS in content.ts, unreferenced but parity-tested). You write marketing COPY about the loop — you
do NOT build the loop.

Deliverables:
(1) A supply-side section/hero beat: "upload one offer PDF -> live catalog -> deploy" — the
feasibility story. Either a new Supply section component (register it in page.tsx; copy + any new
route in content.ts) or a dedicated beat in Hero/About. Name the real mechanic: a multimodal
extraction turns the PDF into packages/items/artists the engine prices; an admin refines it in chat
before publishing.
(2) Keep the existing real Star Global stats (15 / 55,000+ / 350,000 / 1,500+) exactly as-is.
(3) Keep the primary CTAs pointing at BOTH sides: /admin (author) and /concierge (book), plus the
sample plan routes.sampleOrder (/order/SGA-7F3K). Frame the labels as the two-sided choice.
(4) Keep landing tests green; ADD real Testing-Library assertions (render + query what the user
sees) for the new supply beat's heading + body; keep CTA-href and EN/RO-parity tests passing. If you
add a RO string, add its EN twin so parity holds.

Anti-merge-hell rules:
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init).
- Do NOT touch the engine (packages/core), the agents (packages/ai, api/chat/route.ts), the DB
  (packages/db, migrations, loadCatalog), the catalog (packages/catalog), the admin/concierge route
  bodies, or any other lane. packages/contracts is FROZEN.
- No invented numbers — prices compute only in packages/core; reuse the real stats in content.ts.
- No copy hard-coded in components — strings + routes live in content.ts, keyed by locale.

Workflow: (1) restate your scope in one paragraph; (2) write your plan to
docs/superpowers/specs/c1-plan.md (the supply beat's placement, copy, the section component, the new
tests); (3) run /autoplan docs/superpowers/specs/c1-plan.md and apply approved decisions; (4) write
the section tests FIRST (TDD), then implement the copy/component until green; (5) verify: pnpm verify
green AND pnpm e2e landing specs green (e2e/landing.spec.ts) — show evidence; (6) run /ship to open a
PR to main (do not auto-merge). Note any content.ts route additions in the PR description.
```

## Workflow

1. **Orient** — read the design spec + the current `(marketing)/*`; restate scope + owned files; confirm the three CTA routes and the real stats you must preserve.
2. **Plan** — `docs/superpowers/specs/c1-plan.md` (the supply beat's placement + copy, new section component vs. Hero/About beat, the new tests, EN-only-on-screen with RO parity kept).
3. **Review** — `/autoplan docs/superpowers/specs/c1-plan.md`; apply approved decisions.
4. **TDD** — write the new section's Testing-Library assertions first (heading + body), keep CTA-href + EN/RO-parity tests; implement copy/component to green.
5. **Verify** — `pnpm verify` green; `pnpm e2e` landing specs green (`e2e/landing.spec.ts`); show evidence.
6. **Ship** — `/ship`; PR to `main` (not auto-merged). Call out any `content.ts` route additions for the integrator.
