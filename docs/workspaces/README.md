# Apogee — Two-Sided MVP Workspaces

> **Start here:** **[`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md)** — the dispatch index. The design
> (why + architecture) is
> [`docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md`](../superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md).

The MVP is a **two-sided product**: an **admin side** that turns uploaded PDFs into a live catalog
(+ a chat to author offers), and a **class-director side** that books from that catalog by chat.
Built on the already-shipped I1–I8 base. Each lane below is a **paste-ready brief** — open it, copy
its **Initial prompt**, run it in a Conductor workspace.

## The active lanes

**Computer A — Supply (admin authors the catalog):**

- [F1 — DB-backed catalog](./F1-db-backed-catalog.md) _(foundation — lands first)_
- [A1 — PDF extraction pipeline](./A1-pdf-extraction-pipeline.md)
- [A2 — Admin authoring chat + review](./A2-admin-authoring-chat.md)

**Computer B — Demand (director books by chat):**

- [M1 — Engine hero math](./M1-engine-hero-math.md) · [M2 — Director agent on DB catalog](./M2-director-agent-db-catalog.md) · [M3 — Confirm + session cart](./M3-confirm-order-session-cart.md) · [M4 — Shareable plan + QR](./M4-shareable-plan-qr.md)

**Cross:** [C1 — Landing (two-sided)](./C1-landing-two-sided.md) · [C2 — QA + full-loop demo script](./C2-qa-demo-script.md)
**Stretch:** [S1 venue images (W14)](./W14-venue-image-studio.md) · [S2 toca (W15)](./W15-toca-designer-live-preview.md)

The older `W01–W21` briefs are the prior backlog — most are **DONE** or **CUT** (disposition in
**Part F** of the master plan). W09 and W10 are **revived** as A1 and A2.

## How to run a lane

1. New Conductor workspace off `main`.
2. Open the lane brief, copy its **Initial prompt** verbatim, paste it.
3. The agent runs the 6-step workflow: orient → plan → `/autoplan` → build (TDD) → `pnpm verify`
   → `/ship` a PR. It does not auto-merge.

`conductor.json` boots each on its own port; `.env` copies via `.worktreeinclude` (`pnpm doctor`
to confirm keys). **The app exists — do NOT scaffold.**

## Run order

**F1 first** (the DB-backed catalog both sides depend on). Then Computer A runs A1→A2 and Computer
B runs M1→M4 + C1 (+ stretch) in parallel. **C2 runs last** (it tests the whole loop offline on
PGlite). The **GC-R1 golden** + a **`loadCatalog` contract test** are the cross-lane gates.

## The three rules

1. **The engine owns money.** Integer bani; `packages/core` is the only place a price computes.
   Admin edits prices (data); the engine computes totals; every surface renders from `BookingSummary`.
2. **One owner per seam.** `db`→F1 · `core`→M1 · `ai`+chat route→M2 · admin→A2 · extract→A1 ·
   order→M4 · marketing→C1. Everything else is additive.
3. **DB-backed, offline.** The catalog lives in PGlite locally (real Postgres, no cloud); Neon is prod.
