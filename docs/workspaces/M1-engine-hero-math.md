# M1 — Engine Hero Math

> **Computer B · Wave 1 · Depends: F1 (`loadCatalog` interface) · Owns: `packages/core/**`(+ one optional`Cart`field in`packages/contracts`).\*\*

> The class-rep HERO: the deterministic engine produces the **canonical GC-R1 numbers** and **coaches** ("the live band is INCLUDED at 150 graduates"). Every total is integer bani, computed here and nowhere else. This is the cross-lane gate — engine output, the golden test, and the deck all cite the same number.

## README

**Context.** `packages/core/src/engine.ts` `computeClassScale` is the per-graduate path for the
class-rep flow. Today it sums `findItem(sku).priceBani × qty × classSize` and stops — the two
headline features are **unbuilt**: (1) the **threshold unlocks** in `packages/catalog/src/config.ts`
`THRESHOLDS` (live band INCLUDED ≥150, national artist INCLUDED ≥200) are inert config, and
(2) **artist economics** (`packages/catalog/src/artists.ts` `feeEurCents`, formula in the file
header) live only in a comment. An artist also **cannot enter a `Cart`**: `Cart.items` is
`{sku,qty}` over the CATALOG only, so `findItem(artistSlug)` → undefined → the engine silently
skips it. Consequently the headline **133,500 / 171,000 RON** numbers cannot be produced, and the
existing `engine.test.ts:19` golden is **mis-named** — it asserts `42,000 RON` for a _different_
cart (EXPERT + outdoor only, no banquet/afterparty).

**Goal.** Make the class-rep HERO math real in `computeClassScale` so the engine produces the
canonical **GC-R1** numbers from MASTER-PLAN Part C and surfaces the INCLUDED-threshold rule on
the summary, while keeping money strictly integer **bani** inside `packages/core`.

**Do FIRST — pin the canonical GC-R1 cart (MASTER-PLAN Part C; confirm the totals by hand):**

```
Class: liceu, EXPERT, outdoor, 150 graduates, banquet (560/attendee), afterparty
  EXPERT 200 + OUTDOOR 80 + BANQUET 560 + AFTERPARTY 50 = 890 RON/grad
  → 133,500 RON total.   Live band: INCLUDED (≥150) → +0 marginal.   [the coach moment]
+ Antonia (€7,500):  7500 × 5.0 / 150 = 250 RON/grad
  → 1,140 RON/grad → 171,000 RON total.
Bump to 200 graduates → national artist INCLUDED (≥200); INNA (€22,000) as a PAID headliner
  = 22000 × 5.0 / 200 = 550 RON/grad.
```

These three numbers (`133,500` · `171,000` · the `550 RON/grad` 200-grad case) are what the engine
must produce, the test must assert, and the deck must show.

**Scope (you own these, exclusively):**

- `packages/core/src/**` — `computeClassScale` (threshold unlocks + artist economics + the applied
  rule / why-line), `engine.test.ts` (rewrite the golden), supporting `money.ts` helpers if needed.
- **One optional field** `artistSlug?: string | null` on `Cart` in `packages/contracts/src/index.ts`
  — see the contract note below. `packages/core` is the **sole consumer**, so M1 edits the contract
  directly (the proposal-queue does not propagate across workspaces) and records it in
  `.context/contract-changes.md` for the integrator's awareness.

**Out of scope / do NOT touch:** the agent (`packages/ai` — M2 calls you), the chat route, the chat
UI / `concierge-client.tsx` (M3), the order page (M4), catalog _data_ values (read `THRESHOLDS`,
`ARTISTS`, `findArtist` from `@venue/catalog`; do not edit them), any admin or DB code. F1 owns the
DB read path; you only consume the `Cart` shape it loads.

**The artist-in-cart change (`Cart.artistSlug?`).** The engine reads the artist from a NEW optional
field rather than from `items[]`, because artists are disjoint from the SKU catalog. Add
`artistSlug?: string | null` to `Cart`. Because `packages/core` is the only reader and the queue is
non-propagating, **edit `packages/contracts` directly**, then append a one-line record to
`.context/contract-changes.md` ("M1: added optional `Cart.artistSlug` — engine artist economics").
A plain `Cart` without the field stays valid (optional), so no other lane breaks.

**Deliverables.**

1. **Threshold unlocks** in `computeClassScale` — read `THRESHOLDS` from `@venue/catalog`. At
   `classSize ≥ 150` the **live band is INCLUDED** (adds **0** marginal bani); at `≥ 200` the
   **national artist is INCLUDED**. Surface each unlock as an applied rule / a `why`-line on the
   summary (e.g. `appliedRules: ["THRESHOLD_LIVE_BAND_INCLUDED"]`, `why: "Live band INCLUDED at 150
graduates."`) so the agent (M2) and card can show "INCLUDED at 150". The INCLUDED artist adds a
   line at **0 bani** (or an explicit rule line) — never a negative or a hidden total.
2. **Artist economics** — when `cart.artistSlug` is set and that artist is NOT the INCLUDED tier,
   compute `costPerGradBani = roundBani(feeEurCents × EUR_DISPLAY_RATE / classSize)` using the real
   fee from `findArtist(slug)`; add it as a per-graduate line that scales by `classSize` like other
   `per_graduate` lines. All arithmetic via `roundBani`/`money` — integer bani only.
3. **Cart field** — `artistSlug?: string | null` added to `Cart` (contract edit + changelog note as
   above). Guard `null`/`undefined`/unknown-slug → no artist line (degrade, never throw).
4. **Golden test (TDD, write first)** — assert the canonical GC-R1 totals: the 150-grad
   `133,500 RON / 890 per-grad` base **with the live-band INCLUDED rule present and +0 marginal**;
   the `+Antonia` delta → `171,000 RON / 1,140 per-grad`; the 200-grad national-artist-INCLUDED
   case + INNA paid headliner `550 RON/grad`. Reuse the literal-VAT style of the existing test.
   **Rename / rewrite the mis-named `engine.test.ts:19` "GC-R1 = 42,000" test** — it is a different
   cart; keep it (renamed, e.g. "EXPERT+outdoor only") and add the canonical golden as the single
   gate.

**Definition of done.** The canonical GC-R1 golden asserts `133,500` · `171,000` · the `550 RON/grad`
200-grad case and the INCLUDED-at-150 rule, and is green; the existing test is renamed (not deleted);
money stays integer bani inside `packages/core`; `Cart.artistSlug?` added with a `.context/
contract-changes.md` note; only owned files changed; `pnpm verify` green; PR open (not auto-merged).

**Rubric tie-in.** Working demo on real data **25%** (this is the headline number the live card hits).

**Key references.** MASTER-PLAN Parts B (Lane SPINE M1), **C (canonical GC-R1)**, D (ownership seams),
Appendix (canonical numbers); the design spec `docs/superpowers/specs/2026-06-06-two-sided-admin-
concierge-design.md` §3 (engine DI seam) + §8 (B1 golden = the gate); `packages/core/src/engine.ts`
(`computeClassScale`, `roundBani`, `money`), `packages/core/src/engine.test.ts` (the mis-named test),
`packages/catalog/src/{config.ts (THRESHOLDS),artists.ts (feeEurCents, findArtist)}`,
`packages/contracts/src/index.ts` (`Cart`, `EUR_DISPLAY_RATE`).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Engine Hero-Math lane (M1) for the Apogee monorepo (demand side, Computer B). The app
ALREADY EXISTS — do NOT scaffold (no create-next-app, no shadcn init). Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md (the design
spec), docs/workspaces/00-MASTER-PLAN.md (Parts B, C, D + the Appendix), then
packages/core/src/engine.ts + money.ts + engine.test.ts, packages/catalog/src/{config.ts,artists.ts,
items.ts}, and packages/contracts/src/index.ts.

Restate, in one paragraph, your scope: you own packages/core/** and add ONE optional field to Cart.
You do NOT touch packages/ai (M2 calls you), the chat route, concierge-client.tsx (M3), the order
page (M4), catalog DATA values, or any admin/DB code (F1 owns the DB read path; you consume the Cart
shape).

Goal: make the class-rep HERO math real in computeClassScale so the engine produces the canonical
GC-R1 numbers (MASTER-PLAN Part C) and COACHES on thresholds.

Do FIRST: pin the canonical GC-R1 cart from Part C and confirm the totals by hand —
  liceu, EXPERT+OUTDOOR+BANQUET(560/attendee)+AFTERPARTY, 150 grads = 890 RON/grad = 133,500 RON;
  live band INCLUDED (>=150) adds 0; +Antonia (7500 EUR x 5.0 / 150 = 250/grad) => 1,140/grad =
  171,000 RON; bump to 200 grads => national artist INCLUDED (>=200), INNA (22000 EUR x 5.0 / 200 =
  550/grad) as a PAID headliner. These are the numbers the test asserts and the deck shows.

Implement:
(1) Threshold unlocks in computeClassScale: read THRESHOLDS from @venue/catalog. classSize >= 150 =>
    live band INCLUDED (adds 0 marginal bani); >= 200 => national artist INCLUDED. Surface each as an
    applied rule / why-line on the summary so M2 and the card can show "INCLUDED at 150". The INCLUDED
    item is a 0-bani line (or explicit rule line) — never negative, never hidden.
(2) Artist economics: when cart.artistSlug is set and is NOT the INCLUDED tier, costPerGradBani =
    roundBani(feeEurCents * EUR_DISPLAY_RATE / classSize) using the real fee from findArtist(slug);
    add it as a per-graduate line that scales by classSize. All math via roundBani/money — integer
    bani only.
(3) Cart change: add ONE optional field artistSlug?: string | null to Cart. packages/core is the SOLE
    consumer and the proposal-queue does NOT propagate across workspaces, so EDIT packages/contracts
    directly, then append a one-line note to .context/contract-changes.md ("M1: added optional
    Cart.artistSlug"). A plain Cart without the field stays valid (optional) — no other lane breaks.
    Guard null/undefined/unknown slug => no artist line (degrade, never throw).
(4) Golden test (TDD — write it FIRST): assert 133,500 RON / 890 per-grad with the live-band INCLUDED
    rule present and +0 marginal; +Antonia => 171,000 / 1,140; 200-grad national-artist-INCLUDED case
    + INNA paid headliner = 550 RON/grad. RENAME the mis-named engine.test.ts "GC-R1 = 42,000" test
    (it is a different cart: EXPERT+outdoor only) — keep it renamed and add the canonical golden as
    the single gate.

Money is integer bani; packages/core is the ONLY place prices compute. Import only @venue/contracts +
@venue/catalog + your lane. Keep pnpm verify green.

Workflow: (1) restate scope in one paragraph; (2) write your plan to docs/superpowers/specs/m1-plan.md;
(3) run /autoplan docs/superpowers/specs/m1-plan.md and apply approved decisions; (4) TDD — write the
canonical GC-R1 golden FIRST, then implement until green; (5) verify: pnpm verify green — show the
output; (6) run /ship to open a PR to main (do NOT auto-merge), calling out the Cart.artistSlug
contract change in the PR description. Cross-reference: F1 (loadCatalog / Cart shape), M2 (consumes
this engine), M3 (confirm flow), M4 (renders BookingSummary).
```

## Workflow

1. **Orient** — read the docs; restate scope + owned files; **pin the canonical GC-R1 cart by hand** before any code.
2. **Plan** — `docs/superpowers/specs/m1-plan.md` (threshold-unlock mechanics, artist-economics formula, the `Cart.artistSlug` field, the golden cases).
3. **Review** — `/autoplan docs/superpowers/specs/m1-plan.md`; apply approved decisions.
4. **TDD** — write the canonical GC-R1 golden test FIRST (133,500 / 171,000 / 550-per-grad + the INCLUDED rule); implement `computeClassScale` to green; rename the old `42,000` test.
5. **Verify** — `pnpm verify` green; show output; confirm only owned files changed (+ the one contract field, noted in `.context/contract-changes.md`).
6. **Ship** — `/ship`; PR to `main` (not auto-merge); call out the `Cart.artistSlug` contract change for the integrator.
