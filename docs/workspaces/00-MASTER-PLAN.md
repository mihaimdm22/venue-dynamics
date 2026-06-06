# Apogee — Two-Sided MVP Master Plan (rewritten 2026-06-06)

> **What this is.** The dispatch index for the **two-sided demo MVP** — an admin side that turns
> uploaded PDFs into a live catalog, and a class-director side that books from it by chat — run
> across **two computers with parallel agents**.
>
> **The design (why + architecture):**
> [`docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md`](../superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md).
> **Each lane below is a paste-ready brief file** — open it, copy its Initial prompt, run it.
>
> **Read order for an agent:** this file → your lane brief → the design spec → `CLAUDE.md` →
> `ARCHITECTURE.md` → Part C (canonical numbers) here.

---

## ▶ Reality (audited 2026-06-06)

The **Initial-8 (I1–I8) already shipped** a green, offline-capable app: Next 16.2.7, `pnpm verify`
passes (304 tests, 98% coverage, real 90/90/90 gate), boots in 272ms with no DB or keys. The old
"21 workspaces from a skeleton" plan was stale; most of W01–W08 + W17–W21 is **done** (disposition
in Part F). This plan is the **two-sided expansion** on top of that green base.

## The demo as one loop

> **Star Global uploads their 2025 offer PDF → Apogee extracts it into a live catalog → an admin
> refines a package in chat → a class director opens their concierge and is quoted from _that
> catalog_ → builds a 150-grad plan priced by the engine (threshold unlocks + artist economics) →
> "book it" → QR-shareable plan.** Both sides, one real local DB (**PGlite**, offline).

**The one architectural shift:** the catalog becomes **DB-backed** (shared source of truth). Admin
writes it; the director reads it through the engine's existing DI seam. Money invariant holds —
admin edits _prices_ (data); `packages/core` is the only place a _total_ is computed.

---

## Part A — Lane index (each is a dispatchable brief)

| Lane                                  | Brief file                                                               | Computer | Wave | Depends | Primary rubric                  |
| ------------------------------------- | ------------------------------------------------------------------------ | -------- | ---- | ------- | ------------------------------- |
| **F1** DB-backed catalog (foundation) | [F1-db-backed-catalog.md](./F1-db-backed-catalog.md)                     | A        | 0    | —       | Tech 15% · Feasibility 10%      |
| **A1** PDF extraction pipeline        | [A1-pdf-extraction-pipeline.md](./A1-pdf-extraction-pipeline.md)         | A        | 1    | F1      | Solution 20% · Feasibility 10%  |
| **A2** Admin authoring chat + review  | [A2-admin-authoring-chat.md](./A2-admin-authoring-chat.md)               | A        | 2    | F1, A1  | Solution 20% · Feasibility 10%  |
| **M1** Engine hero math               | [M1-engine-hero-math.md](./M1-engine-hero-math.md)                       | B        | 1    | F1      | Working demo 25%                |
| **M2** Director agent on DB catalog   | [M2-director-agent-db-catalog.md](./M2-director-agent-db-catalog.md)     | B        | 1    | F1, M1  | Solution 20% · Working demo 25% |
| **M3** Confirm order + session cart   | [M3-confirm-order-session-cart.md](./M3-confirm-order-session-cart.md)   | B        | 2    | M2      | Working demo 25%                |
| **M4** Shareable plan + QR            | [M4-shareable-plan-qr.md](./M4-shareable-plan-qr.md)                     | B        | —    | —       | Solution 20%                    |
| **C1** Landing (two-sided story)      | [C1-landing-two-sided.md](./C1-landing-two-sided.md)                     | cross    | —    | —       | Pitch 10% · Impact 20%          |
| **C2** QA + full-loop demo script     | [C2-qa-demo-script.md](./C2-qa-demo-script.md)                           | cross    | last | all     | Working demo 25% · Pitch 10%    |
| **S1** Venue image studio (stretch)   | [W14-venue-image-studio.md](./W14-venue-image-studio.md)                 | B        | —    | F1      | Solution 20%                    |
| **S2** Toca live preview (stretch)    | [W15-toca-designer-live-preview.md](./W15-toca-designer-live-preview.md) | B        | —    | F1      | Solution 20%                    |

9 must-win lanes + 2 stretch. **F1 is the foundation both computers build on — it lands first.**

---

## Part B — Two-computer run strategy

```
Computer A — "Supply" (admin authors the catalog)
  F1  DB-backed catalog (FOUNDATION — land first, supervised)
   └─> A1  PDF extraction ──> A2  Admin authoring chat + review

Computer B — "Demand" (director books from the catalog)
  M1  Engine hero math ──> M2  Director agent (reads F1 catalog) ──> M3  Confirm + cart
  M4  Shareable plan + QR        (parallel; no spine dependency)
  C1  Landing (two-sided)        (parallel)
  S1/S2 stretch                  (parallel upside; cherry-pick if green)

Both: C2  Full-loop QA + demo script  (last — tests the whole loop offline on PGlite)
```

**Step 1 — land F1 first** (supervised). It freezes the catalog schema + the `loadCatalog(db)`
interface + the PGlite seed that everything else builds against.
**Step 2 — fan out** A1/A2 on Computer A and M1→M4 + C1 (+ stretch) on Computer B. Each opens a
PR; no auto-merge. M-lanes code against F1's `loadCatalog` interface + the seed.
**Step 3 — integrate** in dependency order; run C2 last. The **GC-R1 golden test** + a
**`loadCatalog` contract test** are the cross-lane gates `pnpm verify` enforces.

**Honest note on "a lot of agents":** ~9 lanes is the real parallel width; a few are serial
chains (F1→A1→A2, M1→M2→M3). Extra agents pay off as the stretch swarm + redundancy + QA, not by
forcing parallelism onto the serial spines.

---

## Part C — Canonical numbers (pin before coding; engine = test = deck)

Catalog (RON/grad): EXPERT 200 · BASE 100 · VIP 260 · OUTDOOR 80 · AFTERPARTY 50 ·
BANQUET 560/attendee. VAT 21% embedded; EUR rate 5.0; `roundBani` ROUND_HALF_UP.

**Canonical GC-R1** (M1 implements + golden-tests this; the existing `engine.test.ts` "GC-R1 =
42,000" is a _different_ cart — rename it):

```
150 grads, EXPERT + outdoor + banquet + afterparty = 890 RON/grad → 133,500 RON
  live band INCLUDED (≥150) → +0   [the coach moment]
+ Antonia €7,500 (7500 × 5.0 / 150 = 250/grad) → 1,140/grad → 171,000 RON
200 grads → national artist INCLUDED (≥200); INNA €22,000 = 550 RON/grad
```

---

## Part D — Ownership & conflict map (one owner per seam)

- `packages/db/**` (schema, seed, `loadCatalog`, PGlite) → **F1**
- `packages/core/**` → **M1**
- `packages/ai/**` + `apps/web/src/app/api/chat/route.ts` → **M2** (M3 also edits `ai/tools.ts` confirmOrder)
- `apps/web/src/app/api/admin/extract/**` + extraction lib → **A1**
- `apps/web/src/app/(admin)/admin/**` + admin agent tools → **A2**
- `apps/web/src/components/concierge-client.tsx` + `apps/web/src/lib/store.ts` → **M3**
- `apps/web/src/app/order/**` + `apps/web/src/lib/share.ts` → **M4**
- `apps/web/src/app/(marketing)/**` → **C1**
- `e2e/**`, `playwright.config.ts`, `docs/DEMO-SCRIPT.md` → **C2**
- **Contracts/schema:** F1 owns DB schema changes; M1 adds the one `Cart.artistSlug?` field
  directly (sole consumer). No proposal-queue (it doesn't propagate across Conductor workspaces).

New packages/route-groups are additive (low conflict). Migrations: F1 takes the next free band.

---

## Part F — W01–W21 disposition (updated for the two-sided MVP)

| Old W                                                                   | Now                                                    | Lane                                                         |
| ----------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------ |
| W01 Contracts/Schema · W02 Design system · W04 Catalog · W06 Chat UI    | **DONE** (I1–I3)                                       | —                                                            |
| W17 Landing · W18 Testing · W19 Security · W20 Perf · W21 Observability | **DONE** (I5–I8)                                       | (W17→C1 refresh, W18→C2 e2e)                                 |
| W03 Pricing engine                                                      | **MVP-ACTIVE**                                         | → **M1**                                                     |
| W05 Concierge agent                                                     | **MVP-ACTIVE**                                         | → **M2**                                                     |
| W07 Share + QR                                                          | **MVP-ACTIVE**                                         | → **M4**                                                     |
| **W09 RAG ingestion**                                                   | **REVIVED (partial)**                                  | → **A1** (PDF→catalog extraction; RAG _retrieval_ still cut) |
| **W10 Admin / CRM**                                                     | **REVIVED (authoring)**                                | → **A2** (admin authoring chat; full CRM still cut)          |
| W08 i18n                                                                | **CUT for demo** (toggle removed in C2; RO copy ready) | —                                                            |
| W11 Booking · W12 Magic links · W13 Whitelabel · W16 Multi-agent        | **CUT** (backlog)                                      | —                                                            |
| W14 Venue images · W15 Toca                                             | **STRETCH**                                            | → **S1 / S2**                                                |

New, not in the old 21: **F1** (DB-backed catalog), **M3** (confirm + session cart), **C2**
(full-loop QA + demo script). The two-sided loop is what the skeleton plan never had.

---

## Part G — Conventions (every lane)

- **The engine owns money.** Integer bani; `packages/core` is the only place a price computes.
  Admin edits prices (data); the engine computes totals. Every surface renders from `BookingSummary`.
- **The app exists — do NOT scaffold.** Keep `pnpm verify` green. Open a PR; do not auto-merge.
- **You own ONLY your listed files.** Import only `@venue/contracts` + your lane + declared deps.
- **The 6-step workflow:** orient → plan to `docs/superpowers/specs/<lane>-plan.md` → `/autoplan`
  it → build TDD → `pnpm verify` (+`/qa` for UI) → `/ship` a PR with the rubric tie-in.
- **Definition of done:** `pnpm verify` green · scope delivered · only owned files changed · PR open.

---

<!-- AUTONOMOUS DECISION LOG -->

## Decision log

| #    | Date  | Decision                                                                                                               | Class                   |
| ---- | ----- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1–10 | 06-06 | (prior) reframe 21→demo-MVP; hero-flow bet; M1 needs contract field; GC-R1 pin; stateless /order; etc.                 | see git history         |
| 11   | 06-06 | **Two-sided expansion** — admin PDF-ingestion + authoring chat + class-director concierge, DB-backed catalog on PGlite | Premise (user-directed) |
| 12   | 06-06 | Revive W09→A1 (offer extraction) and W10→A2 (authoring), keep RAG-retrieval / full-CRM cut                             | Scope                   |
| 13   | 06-06 | Demo DB = PGlite local (real Postgres, offline); Neon stays prod                                                       | Taste→approved          |
| 14   | 06-06 | PDF extraction = multimodal LLM (one source PDF is scanned) + staging review + deterministic seed net                  | Eng                     |
