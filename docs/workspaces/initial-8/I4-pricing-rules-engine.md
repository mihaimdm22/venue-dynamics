# I4 — Pricing & Rules Engine (+ golden tests)

> **Initial 8 (independent — run now).** · **Depends on:** `main` only · **Independent of:** the other 7.
> Delivers the full, pure single-cart engine (R1–R13 + discount order + optimizeForBudget) with exhaustive REAL golden tests, compiled and green against existing contracts + inline fixtures alone.

## README

**Context.** `packages/core` is the single source of truth for every price — the model never computes money. Today the engine has a partial `computeSummary` + `validate` + a skeleton `applyMutation`, and five golden tests. This lane completes the full engine: rules R1–R13, the canonical discount-application order, `optimizeForBudget`, and exhaustive REAL golden tests — all correct to the bani. It uses the existing `@venue/contracts` types and inline fixtures so it compiles and tests green **alone**; I1's richer catalog is drop-in at merge. Class-scale per-graduate pricing and threshold unlocks (artist economics, live band ≥150, etc.) are a backlog fast-follow after contracts consolidation; they are explicitly out of scope here.

**Goal.** A rock-solid, pure, fully golden-tested pricing/rules engine that proves correctness to the bani for the individual-booking flow.

**Scope (you own these, exclusively):**

- `packages/core/**` — `engine.ts`, `money.ts`, `engine.test.ts` (expand), any new `*.test.ts` files, `index.ts`

Pure functions only: cart in, snapshot out. No I/O, no React, no LLM.

**Out of scope / do NOT touch:** `packages/contracts` (frozen — `BookingSummary`, `Cart`, `MutationResult`, `Violation`, etc. already exist; do not edit; keep any new type **local to `packages/core`**), `packages/catalog` (read-only — use the existing typed stub + inline fixtures so you do not depend on I1; I1's richer seed is drop-in at merge), `packages/ai` (I2), `packages/db` (I1), `packages/ui` (I3), any `apps/` file. No LLM, no network, no database calls anywhere in this package.

**Deliverables.**

1. **Money core** — `roundBani(n)` = ROUND_HALF_UP via integer math (`Math.floor(n + 0.5)`, never `Math.round` or banker's rounding); `formatMoney(bani, currency, locale)` producing `"1.631,15 RON"` / `"326,23 EUR"` style strings; EUR derived at display rate `5.0` (`roundBani(bani / 100 / 5)`); VAT 21% embedded (`vatBani = totalBani - roundBani(totalBani / 1.21)`); a boundary test asserting that `roundBani(0.5)` = 1 (half-up, not banker's).
2. **`applyMutation` / `computeSummary` / `validate`** implementing rules R1–R13:
   - R1: exactly one auto-added `CEREMONY_TICKET` in every cart.
   - R2/R3: gown requires ticket; hood requires gown — cascade removal when the parent is removed.
   - R4: after-party requires ticket + guest age assertion (`guestAge >= 18`) + `qty <= 1 + guestCount`.
   - R8: guest cap hard-blocked at 10 (returns a `Violation`, never silently drops).
   - R11: tier exclusivity — mutate to the new tier, never duplicate `PKG_*` items.
   - R12: per-line bani rounded half-up (never truncated).
   - R13: one explicit confirm step required before the booking is considered `confirmed`.
3. **Discount order** (R10, deterministic, never double-applied):
   - Bundle replaces constituent parts: R5 and R6 do NOT stack on items already in a bundle.
   - R5: group-guest tier discount on a-la-carte `EXTRA_GUEST` only: 1–3 guests = 0%, 4–6 = 10%, 7+ = 15%, applied per-line.
   - R6: photo + video combo −12% on the video line only (a-la-carte only, not under a bundle).
   - Subtotal computed after R5/R6.
   - R9: early-bird −5% on subtotal if `cart.ceremonyDateISO` is confirmed ≥30 days from now (30 days = inclusive boundary: 30 days early qualifies, 29 days does not).
   - VAT-inclusive total (VAT is never added on top — it is already in the price).
4. **`optimizeForBudget(cart, ceilingBani)`** — deterministic value-ranked swaps: try dropping `VIDEO_FULL` → `VIDEO_HIGHLIGHT` first; then downgrade `PHOTO` tiers from highest to lowest; never sacrifice `CEREMONY_TICKET`, `GOWN`, or confirmed guests unless the caller explicitly passes `allowCoreDrops: true`; returns a fully re-validated `BookingSummary` + `swaps: Array<{ from: string; to: string; savedBani: number; reason: string }>`. At least 3 golden tests covering: a cart over budget that optimizes to under; a cart already under budget (no swaps); and a cart where budget is impossible to meet within the no-core-drop constraint (returns best-effort + explains why).
5. **`Violation[]`** returned as structured objects with `{ rule, sku?, message: { en, ro } }` — never thrown as exceptions.
6. **Golden snapshots with EXACT bani** (all values from the 10x plan — do not invent):
   - Bundle savings: Essentials 45,000 bani (450 RON list → 39,900 bani / 399 RON bundled, saving 5,100 / 51 RON); Classic 110,000 bani list → 94,900 / 949 RON, saving 15,100 / 151 RON; Grand 213,000 bani list → 174,900 / 1,749 RON, saving 38,100 / 381 RON.
   - R5 group tiers: assert 3 guests = 0% discount, 5 guests = 10%, 8 guests = 15% on a-la-carte `EXTRA_GUEST` lines.
   - R6 combo: assert −12% applies to the video line when photo + video are both a-la-carte; assert −12% does NOT apply when video is inside a bundle.
   - R8 cap: assert that adding an 11th guest returns a `Violation` with `rule: "GUEST_CAP"` and does not mutate the cart.
   - Canonical worked example: Classic bundle + 4 a-la-carte `EXTRA_GUEST` (R5: 10% off guest lines) + `AFTER_PARTY` × 3, ceremony date 35 days from now (R9: 5% early-bird on subtotal) → **163,115 bani / 1,631.15 RON** total, embedded VAT **28,309 bani**. This exact figure must appear in a test named `canonical-worked-example`.

**Definition of done.** The engine is pure (imports only `@venue/contracts` + `@venue/catalog` types, no I/O); the full golden suite is green to the bani (including the 163,115-bani canonical example); ≥90% REAL coverage on `packages/core`; `pnpm verify` green; PR open. Compiles and tests pass without any other lane on `main`.

**Rubric tie-in.** Working demo on real data 25% (correctness is won here) + Tech & Architecture 15%.

**Key references.** `docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md` §"Pricing/rules engine" + §"Evals / tests for correctness" (the 163,115-bani worked example + bundle numbers) + Locked Decisions D2/D3/D5/D7; `docs/workspaces/00-MASTER-PLAN.md` Appendix (canonical numbers + VAT/EUR/rounding rules); current `packages/core/src/engine.ts`, `packages/core/src/engine.test.ts`, `packages/core/src/money.ts`; `packages/contracts/src/index.ts` (the frozen types).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Pricing & Rules Engine lane (I4) for the Apogee monorepo — one of 8 INDEPENDENT initial
workspaces. Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md (especially
the "REVISION" + locked-stack section AND the Appendix canonical numbers), docs/workspaces/initial-8/
I4-pricing-rules-engine.md, TODOS.md, the current packages/core/src/engine.ts +
packages/core/src/engine.test.ts + packages/core/src/money.ts + packages/contracts/src/index.ts, and
10x-plan sections "Pricing/rules engine" and "Evals / tests for correctness" in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: complete the pure pricing/rules engine to production quality with exhaustive golden tests.
Deliver:

(1) money.ts: roundBani = ROUND_HALF_UP via Math.floor(n + 0.5) — NEVER Math.round or banker's;
formatMoney(bani, currency, locale); EUR at display rate 5.0; VAT 21% embedded (vatBani = totalBani -
roundBani(totalBani / 1.21)); a boundary test asserting roundBani(0.5) = 1.

(2) Full applyMutation/computeSummary/validate with R1–R13: R1 exactly one auto CEREMONY_TICKET; R2/R3
gown->ticket + hood->gown cascade on removal; R4 after-party requires ticket + age>=18 + qty<=1+guests;
R8 guest cap hard-blocked at 10 (Violation, not silent drop); R11 tier exclusivity (mutate, no dup);
R12 bani rounded half-up per line; R13 one explicit confirm required. Violations are structured
{ rule, sku?, message:{en,ro} } — never thrown.

(3) Deterministic discount order (R10, never double-applied): bundles replace parts (R5/R6 do NOT stack
on bundle items); R5 group-guest tier on a-la-carte EXTRA_GUEST only (1-3=0%, 4-6=10%, 7+=15%); R6
photo+video combo -12% on video line only (a-la-carte only); subtotal; R9 early-bird -5% on subtotal
if ceremonyDateISO is >=30 days out (30 days qualifies, 29 does not); VAT-inclusive total (VAT is
already in the price, never added on top).

(4) optimizeForBudget(cart, ceilingBani): value-ranked swaps (VIDEO_FULL->VIDEO_HIGHLIGHT, then PHOTO
tier downgrades); never drop CEREMONY_TICKET/GOWN/confirmed guests; returns a re-validated
BookingSummary + swaps[{from,to,savedBani,reason}]; >=3 golden tests.

(5) Golden snapshots with EXACT bani from the 10x plan (do not invent numbers):
- Bundle savings: Essentials 45000 list -> 39900 bundled (saving 5100); Classic 110000 -> 94900 (saving
  15100); Grand 213000 -> 174900 (saving 38100).
- R5 tiers: 3 guests = 0%, 5 guests = 10%, 8 guests = 15% on a-la-carte EXTRA_GUEST.
- R6 combo: -12% on video line when photo+video a-la-carte; NOT applied under a bundle.
- R8 cap: 11th guest returns Violation{rule:"GUEST_CAP"}, cart unchanged.
- Canonical worked example (test MUST be named "canonical-worked-example"): Classic bundle + 4 a-la-
  carte EXTRA_GUEST (R5 10%) + AFTER_PARTY x3, ceremony 35 days out (R9 5% early-bird) => 163,115 bani
  / 1,631.15 RON total, embedded VAT 28,309 bani. These exact figures must match to the bani.

Independence + anti-merge-hell rules:
- Build on main only. Do NOT import another lane's new code.
- Do NOT edit packages/contracts — use the existing frozen types (BookingSummary, Cart, MutationResult,
  Violation, etc.) as-is. Keep any new type local to packages/core. If you need a type that doesn't
  exist yet, define it locally and note it as a contract-consolidation proposal in
  .context/contract-changes.md.
- Use the EXISTING @venue/catalog stub + inline fixtures for items you need (CEREMONY_TICKET, GOWN,
  EXTRA_GUEST, PHOTO tiers, VIDEO_FULL, VIDEO_HIGHLIGHT, AFTER_PARTY, bundles). Do NOT depend on I1's
  richer catalog — it is drop-in at merge.
- The app already exists — do NOT scaffold. Do NOT touch packages/ai (I2), packages/db (I1),
  packages/ui (I3), or any apps/ file.
- Money is integer bani. packages/core is the ONLY place prices compute. No money math outside this
  package, ever.

Testing (REAL, >=90% coverage on packages/core — no fake tests): every test asserts exact bani values.
Include: the 5 golden snapshots above + the canonical-worked-example + rule-violation cases (R4 missing
ticket, R8 cap at 10 and 11, R11 tier swap) + boundary tests (R5 at 3/4/7 guests, R9 at 29/30 days,
roundBani(0.5)=1, R6-not-under-bundle). No "is defined", no snapshot-only, no expect(true) filler.

Workflow: (1) read the docs listed above; restate scope and list every file you will create or modify
in packages/core; (2) write docs/superpowers/specs/i4-plan.md (discount-order algorithm, optimizeForBudget
strategy, inline fixture catalog, test matrix with expected bani for each case); (3) run /autoplan
docs/superpowers/specs/i4-plan.md and apply the approved decisions; (4) TDD — write golden tests + rule-
violation tests + boundary tests first, then implement engine to green; keep pnpm verify green throughout;
(5) pnpm verify + confirm coverage >=90% on packages/core; verify the canonical 163,115-bani example
passes to the bani; (6) /ship a PR to main. You must compile and pass tests with zero dependency on the
other 7 lanes.
```

## Workflow

1. **Orient** — read the docs + current `packages/core/src/*` + `packages/contracts/src/index.ts`; restate scope; confirm which catalog SKUs exist on `main` to use as inline fixtures.
2. **Plan** — `docs/superpowers/specs/i4-plan.md` (discount-order algorithm, `optimizeForBudget` strategy, inline fixture catalog, full test matrix with expected bani for every case).
3. **Review** — `/autoplan docs/superpowers/specs/i4-plan.md`; apply approved decisions.
4. **TDD** — write all golden tests (including `canonical-worked-example`) + rule-violation + boundary tests first; implement engine to green; never let `pnpm verify` go red.
5. **Verify** — `pnpm verify`; confirm coverage ≥90% (real) on `packages/core`; confirm the 163,115-bani canonical example matches exactly.
6. **Ship** — `/ship`; PR to `main`. Call out any local types that should be promoted to `packages/contracts` via `.context/contract-changes.md`.
