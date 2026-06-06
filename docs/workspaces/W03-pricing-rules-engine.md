# W03 — Pricing & Rules Engine

> **STATUS — audited 2026-06-06.** 🔨 **MVP-ACTIVE → M1.** Foundation exists; the demo gap is the active task.
> **Already built:** `packages/core/src/engine.ts` (individual R1–R13 + R10 discount order) + `money.ts` (integer bani + embedded VAT) shipped in I4. BUT `computeClassScale` (engine.ts:41–73) is a plain per-graduate multiplier — no threshold unlocks, no artist economics — and the canonical GC-R1 golden is missing: `engine.test.ts:19` asserts a _different_ class-scale `PKG_EXPERT + OUTDOOR` 42,000-RON case.
> **Remaining for the demo (M1):** the hero class-flow math (threshold unlocks + artist economics in `computeClassScale`) + the real GC-R1 golden test. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Parts B/C + the M1 prompt in Part E.

> **Wave 1 (parallel).** · **Depends on:** W01 (contracts) · **Blocks:** W05 (agent tools call this).
> The un-routable-around lane: nothing else can compensate for a wrong number.

## README

**Context.** `packages/core` is the **single source of truth for every price**. The model never
computes money; it calls typed tools whose `execute()` runs this engine and gets back a
re-validated `BookingSummary`. Today the engine has stubs + one golden test. It must grow to the
**real class-scale model**: per-graduate × headcount, minimum-participant rules, threshold
unlocks, artist economics, and the budget pivot — all pure, all golden-tested, all integer bani.

**Goal.** Implement the full deterministic engine for both personas with exhaustive golden
snapshots, so the demo's numbers are provably correct and cross-lane price drift fails instantly.

**Scope (you own these, exclusively):** `packages/core/src/**` — `engine.ts`, `money.ts`,
`engine.test.ts` (+ new test files), `index.ts`. Pure functions only: cart in, snapshot out.

**Out of scope / do NOT touch:** `packages/catalog` (W04 owns the data; you import it),
`packages/contracts` (W01; propose changes via `.context/contract-changes.md`), tools/agent (W05),
UI (W06), DB (W01). No LLM, no I/O, no React in this package.

**Deliverables.**

1. **Money core** — `roundBani()` = ROUND_HALF_UP via integer math (never `Math.round`/banker's);
   `formatMoney(bani, currency, locale)`; EUR derived at display rate 5.0; VAT 21% embedded
   (`vat = total - round(total/1.21)`). Boundary test asserts `.5` rounds up.
2. **Per-grad class engine** — `computeClassPlan(config, selections)`:
   ceremony tier × headcount (BASE 100 / EXPERT 200 / VIP 260 per grad, outdoor +80),
   albums (Oferta I 110 / II 140 per grad), banquet (per-person venue price × headcount),
   afterparty (+min 50/grad), per-grad extras. Min-participant rules (BASE ≥25, EXPERT/VIP ≥20,
   album ≥20, banquet ≥100) return structured `Violation[]`, never throw.
3. **Threshold unlocks** — live band INCLUDED at headcount ≥150; national artist INCLUDED ≥200.
   Engine surfaces the unlock state so the **Threshold Coach** ("add 50 grads → national artist free")
   can narrate it.
4. **Artist economics** — `fitArtists(classSize, budgetPerGradBani)`:
   `artistCostPerGrad = roundBani(feeEurBani × eurRon / classSize)` (+ logistics buffer); returns
   which roster artists fit under the ceiling. Worked: €7,500 ÷ 150 = 250 RON/grad ✓; INNA €22,000 ÷ 200 = 550.
5. **Budget pivot** — `optimizeForBudget(plan, ceilingBaniPerGrad)`: deterministic value-ranked
   swaps (drop afterparty, downgrade venue/tier/album), returns a **fully re-validated**
   `BookingSummary` + explained `swaps[]`. Never sacrifices ceremony seat/gown/confirmed guests
   unless asked. ≥3 golden tests.
6. **Legacy single-cart rules** — keep R1–R13 (auto ceremony ticket, gown/hood cascade,
   after-party gating, guest cap, tier exclusivity, discount order R5/R6/R9) green for the
   individual persona.
7. **Golden snapshots** — exact bani for: each tier × headcount, threshold boundaries (149/150,
   199/200), artist-fit cases, budget-pivot cases, and **GC-R1** (liceu EXPERT outdoor 150 grads,
   560 banquet, afterparty → **15,000,000 bani / 150,000 RON / 1,000 RON-grad**; + Antonia → 187,500 RON).

**Definition of done.** `pnpm --filter @venue/core test` green with the full golden suite; engine
is pure (no imports beyond contracts + catalog); `pnpm verify` green; PR open. The GC-R1 snapshot
matches the master-plan appendix to the bani.

**Rubric tie-in.** Working demo on real data 25% (correctness is won here) + Solution 20% (artist
economics, budget pivot) + Tech 15%.

**Key references.** 10x plan §"Pricing/rules engine", §0.5 C–E (real catalog v2, GC-R1, artist
economics), Locked Decisions D2/D3/D5/D7. Current `packages/core/src/engine.ts` + `engine.test.ts`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Pricing & Rules Engine lane (W03) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W03-pricing-rules-engine.md,
the current packages/core/src/* and packages/catalog/src/index.ts, and 10x-plan sections
"Pricing/rules engine" + §0.5 C–E + Locked Decisions D2/D3/D5/D7 in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: implement the full deterministic pricing engine in packages/core for BOTH personas —
per-graduate × headcount class pricing, minimum-participant rules, threshold unlocks (live band
>=150, national artist >=200), artist-economics (artistCostPerGrad = roundBani(feeEurBani *
eurRon / classSize) + buffer), and optimizeForBudget — plus the legacy R1-R13 single-cart rules.
Everything is pure (cart in, snapshot out), integer bani, ROUND_HALF_UP via integer math. Ship
exhaustive golden-snapshot tests; the GC-R1 case must equal 150,000 RON (1,000 RON/grad) and
187,500 RON with Antonia, to the bani.

You own ONLY packages/core/src/**. Import packages/catalog (W04's data) and @venue/contracts; do
NOT edit either — if you need a contract change, append it to .context/contract-changes.md and use
a local type until it lands. No LLM, no DB, no React here.

Workflow: (1) restate scope; (2) write docs/superpowers/specs/w03-plan.md; (3) run /autoplan on
it and apply decisions; (4) TDD — write the golden snapshots FIRST from the canonical numbers,
then implement until green; (5) `pnpm --filter @venue/core test` + `pnpm verify`; (6) /ship a PR
to main. This lane is the correctness gate for the whole demo — treat a red test as an all-hands stop.
```

## Workflow

1. **Orient** — read the docs; restate scope; confirm the catalog numbers you depend on (W04).
2. **Plan** — `docs/superpowers/specs/w03-plan.md` (functions, rules, the golden cases).
3. **Review** — `/autoplan docs/superpowers/specs/w03-plan.md`; apply decisions.
4. **TDD** — write golden snapshots from canonical numbers first; implement to green.
5. **Verify** — `pnpm --filter @venue/core test`; `pnpm verify`; confirm GC-R1 to the bani.
6. **Ship** — `/ship`; PR to `main`.
