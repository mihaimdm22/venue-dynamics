# C2 — QA + Full-Loop Demo Script

> **Computer B** · **Wave: cross** (lands last; tests the whole loop) · **Depends on:** **F1** (DB-backed catalog + `loadCatalog`), **A1** (PDF extraction), **A2** (admin authoring + publish), **M1–M4** (engine hero math, agent tools, `confirmOrder`, `/order` + QR) · **Owns:** `e2e/**`, `playwright.config.ts`, and a new `docs/DEMO-SCRIPT.md`.
> This lane is the rubric's 25% insurance: a deterministic, offline, key-free Playwright run of the **entire two-sided loop**, the axe-contrast fix, and the 90-second narration with the canonical GC-R1 numbers.

## README

**Context.** `playwright.config.ts` builds + starts the **real** app (not `next dev`) on port
`3100` and runs Chromium; the model is mocked at the network edge (`page.route('**/api/chat')` in
`e2e/fixtures/mock-chat.ts`) so the suite is deterministic and **needs no API key**. Today's specs
cover the demand half only: `e2e/demo.spec.ts` (load `/concierge` → send a message → the engine
summary card builds, EN + RO), `e2e/landing.spec.ts` (every entry link resolves), `e2e/a11y.spec.ts`
(`@axe-core/playwright`, no serious/critical WCAG 2 A/AA violations). The two-sided design
(`docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md`) adds the **supply half**:
admin uploads/extracts → publishes → the director is quoted from _that_ published catalog. The runner
is `pnpm e2e`; one-time browser install is `pnpm test:e2e:install`. The whole loop runs **offline on
PGlite** (`pnpm db:reset:local` seeds real data from `knowledge/`).

**Goal.** Insure the live demo end-to-end and write the narration. The e2e proves the loop **closes
in one run**, offline; the script makes the 90-second pitch land on the exact GC-R1 numbers.

**Scope (you own these, exclusively):** `e2e/**` (new full-loop spec + the existing specs +
`fixtures/`), `playwright.config.ts` (webServer/env wiring if the loop needs the seeded PGlite), and
the new `docs/DEMO-SCRIPT.md`. The axe-contrast fix is a **token change** — coordinate with the
landing/theme owner (route a visual change through `/design-review`); your job is to verify the
violation is gone and **shrink the `KNOWN_BASELINE` allowlist** in `e2e/a11y.spec.ts`.

**Out of scope / do NOT touch:** product feature code in other lanes — the engine
(`packages/core`), agents (`packages/ai`, `api/chat/route.ts`), DB schema/migrations/`loadCatalog`
(`packages/db` — F1), the extraction pipeline (A1), the admin authoring UI (A2), the concierge/order
route bodies (B1/B2). You **drive** those surfaces in a browser and assert; you don't reimplement
them. `packages/contracts` is FROZEN. Don't widen coverage exclusions to pass.

**Deliverables.**

1. **A Playwright e2e of the FULL LOOP, offline on PGlite** (new `e2e/full-loop.spec.ts`):
   **admin uploads/extracts** an offer → **publish** → **director `/concierge` is quoted from the
   published catalog** → **builds a 150-grad plan** (the GC-R1 case: liceu, EXPERT, outdoor, 150,
   banquet, afterparty — band INCLUDED ≥150) → **"book it"** (`confirmOrder`) → **`/order` + QR**.
   Drive it on the **seeded PGlite** so it's deterministic and key-free; keep the chat model mocked
   at the edge (extend `e2e/fixtures/mock-chat.ts` as needed, or add an admin/extract fixture). The
   loop must pass with `pnpm e2e` on a built app, no cloud.
2. **Fix the baselined axe color-contrast** (the TODOS / `TODOS.md` item): bump the offending Apogee
   tokens to ≥4.5:1 (a theme/token change, routed via `/design-review` if it touches visuals), then
   **remove `color-contrast` from `KNOWN_BASELINE`** in `e2e/a11y.spec.ts` for `/` and `/concierge`
   and confirm `e2e/a11y.spec.ts` still passes with the smaller allowlist. The gate already logs the
   baseline on every run — your change should make those lines disappear.
3. **`docs/DEMO-SCRIPT.md`** — the **90-second narration** with the **exact GC-R1 numbers** (master
   plan Part C): 150 grads EXPERT+outdoor+banquet+afterparty = **890 RON/grad → 133,500 RON total**,
   **live band INCLUDED at 150** (the threshold-coach beat: "you just crossed 150 — the live band is
   INCLUDED, +0"); **+Antonia (€7,500) → 250 RON/grad → 1,140 RON/grad → 171,000 RON**; the 200-grad
   bump → national artist INCLUDED. Narrate the two-sided arc: upload PDF → live catalog → publish →
   director quoted → 150-grad plan → coach beat → book it → `/order` + QR.
4. **A fallback note** (in `DEMO-SCRIPT.md` and as a comment in the loop spec): the **PGlite catalog
   is pre-seeded** (`pnpm db:reset:local` from `knowledge/`), so the catalog is always populated —
   the live "upload & extract one PDF" is a _moment on top of_ the seed; **if a live PDF extraction
   wobbles on stage, the seeded catalog still drives the director demo**, and the e2e exercises the
   seeded path so it never depends on a live parse.

**Definition of done.** `pnpm e2e` runs the full loop (admin extract → publish → director quote →
150-grad GC-R1 plan with the INCLUDED-band rule → book → `/order` + QR) green, offline, key-free, on
a built app; `e2e/a11y.spec.ts` passes with `color-contrast` removed from `KNOWN_BASELINE`;
`docs/DEMO-SCRIPT.md` exists with the 90-sec narration, the exact Part C numbers, the threshold-coach
beat, and the pre-seed fallback note; `pnpm verify` green; PR open (not auto-merged).

**Rubric tie-in.** Working demo 25% + Pitch 10%.

**Key references.** `docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md` (§5 the
data-flow loop, §6 demo safety / pre-seed net, §8 testing); `00-MASTER-PLAN.md` Part C (GC-R1
canonical numbers) + the M9 QA prompt; `TESTING.md` (the e2e harness + the a11y known baseline);
current `e2e/{demo,landing,a11y}.spec.ts`, `e2e/fixtures/mock-chat.ts` (`GC_R1_SUMMARY`),
`playwright.config.ts`; `TODOS.md` (the baselined contrast item). Cross-references: tests **F1**
(`loadCatalog` / seeded PGlite), **A1** (extract), **A2** (publish), **M1** (engine hero math +
INCLUDED rule), **M2** (agent threshold coaching), **M3** (`confirmOrder`), **M4** (`/order` + QR).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the QA + Full-Loop Demo-Script lane (C2) for the Apogee monorepo. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md (§5 the loop,
§6 demo safety, §8 testing), docs/workspaces/00-MASTER-PLAN.md (Part C GC-R1 numbers + the M9 QA
prompt), docs/workspaces/C2-qa-demo-script.md, TESTING.md, then the current e2e/{demo,landing,a11y}
.spec.ts, e2e/fixtures/mock-chat.ts (GC_R1_SUMMARY), playwright.config.ts, and TODOS.md (the
baselined axe contrast).

Your job: insure the live two-sided demo end-to-end and write the narration. You DRIVE the app's
surfaces in a browser and assert — you do NOT reimplement other lanes' feature code.

Deliverables:
(1) A Playwright e2e of the FULL LOOP, offline on PGlite (new e2e/full-loop.spec.ts): admin uploads/
extracts an offer -> publish -> director /concierge is quoted from the published catalog -> builds a
150-grad plan (GC-R1: liceu, EXPERT, outdoor, 150, banquet, afterparty; live band INCLUDED >=150) ->
"book it" (confirmOrder) -> /order + QR. Seed the catalog via pnpm db:reset:local (PGlite, from
knowledge/) so it's deterministic and key-free; keep the chat model mocked at the edge (extend
e2e/fixtures/mock-chat.ts or add an extract/admin fixture). Must pass with pnpm e2e on the built app,
no cloud.
(2) Fix the baselined axe color-contrast (the TODOS / TODOS.md item): bump the offending Apogee
tokens to >=4.5:1 (route visual changes via /design-review), then remove "color-contrast" from
KNOWN_BASELINE in e2e/a11y.spec.ts for "/" and "/concierge" and confirm a11y.spec.ts still passes.
(3) docs/DEMO-SCRIPT.md: the 90-second narration with the EXACT Part C numbers — 150 grads EXPERT+
outdoor+banquet+afterparty = 890 RON/grad -> 133,500 RON; live band INCLUDED at 150 (the threshold-
coach beat); +Antonia (€7,500) -> 250 RON/grad -> 1,140 RON/grad -> 171,000 RON; 200-grad bump ->
national artist INCLUDED. Narrate the two-sided arc end to end.
(4) A fallback note (in DEMO-SCRIPT.md + as a comment in the loop spec): the PGlite catalog is
PRE-SEEDED, so the live "upload & extract one PDF" is a moment ON TOP OF the seed — if a live parse
wobbles on stage, the seeded catalog still drives the director demo, and the e2e exercises the seeded
path so it never depends on a live extraction.

Anti-merge-hell rules:
- The app already exists — do NOT scaffold. Own e2e/**, playwright.config.ts, docs/DEMO-SCRIPT.md.
- Do NOT touch other lanes' feature code: packages/core, packages/ai + api/chat/route.ts, packages/db
  (schema/migrations/loadCatalog — F1), the extraction pipeline (A1), the admin UI (A2), the
  concierge/order route bodies (B1/B2). Drive them; don't reimplement. packages/contracts is FROZEN.
- Keep e2e deterministic, offline, key-free (model mocked at the edge; PGlite seed for data).
- The axe-contrast fix is a token change — coordinate via /design-review; don't restyle product UI
  beyond the token, and don't widen coverage exclusions to pass.

Workflow: (1) restate your scope in one paragraph; (2) write your plan to
docs/superpowers/specs/c2-plan.md (the full-loop spec steps, fixtures, the seed wiring, the contrast
token fix + baseline shrink, the script outline); (3) run /autoplan docs/superpowers/specs/c2-plan.md
and apply approved decisions; (4) build the e2e (TDD where it's logic: write the loop assertions, run
red->green) and the script; (5) verify: pnpm verify green AND pnpm e2e green (full loop + a11y with
the smaller baseline) — show the output; (6) run /ship to open a PR to main (do not auto-merge). Note
any playwright.config.ts/env changes and the baseline shrink in the PR description.
```

## Workflow

1. **Orient** — read the design spec (the loop + demo safety) + Part C; read the current e2e specs, fixtures, and config; restate scope + owned files; confirm the GC-R1 numbers and the seeded-PGlite path.
2. **Plan** — `docs/superpowers/specs/c2-plan.md` (full-loop spec steps + fixtures + seed wiring; the contrast token fix and `KNOWN_BASELINE` shrink; the 90-sec script outline with the exact numbers + coach beat + fallback note).
3. **Review** — `/autoplan docs/superpowers/specs/c2-plan.md`; apply approved decisions.
4. **Build** — write the full-loop assertions first (red → green), driving the seeded PGlite app offline with the model mocked; apply the contrast token fix; write `docs/DEMO-SCRIPT.md`.
5. **Verify** — `pnpm verify` green; `pnpm e2e` green (full loop + `a11y.spec.ts` with `color-contrast` removed from the baseline); show the output.
6. **Ship** — `/ship`; PR to `main` (not auto-merged). Note any `playwright.config.ts`/env changes and the baseline shrink for the integrator.
