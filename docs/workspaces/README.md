# Apogee — Parallel Workspaces

> **▶ Run these first:** the **[Initial 8](./initial-8/)** — eight _independent_ workspaces (no
> dependencies on each other) that lay the production foundation + the landing page. Launch all 8
> in parallel tonight. The 21 below are the **backlog** that fans out after. The locked stack
> (OpenRouter + Vercel AI SDK · shadcn · Neon+pgvector · Vercel · ≥90% real coverage) and the
> independence rules are in the **"▶ REVISION"** section of [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md).

This folder decomposes "what's next" for Apogee into **21 Conductor workspaces** that build in
parallel with minimal merge conflict. Start with **[`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md)**
(business framing, target architecture, the ownership/conflict map, run order). Each `Wnn-*.md`
is a self-contained brief: **README** (scope, deliverables, done-criteria, rubric tie-in) +
a paste-ready **Initial prompt** + a **Workflow**.

## How to run one workspace

1. In Conductor, create a new workspace off `main`.
2. Open that workspace's brief, copy the **Initial prompt** block verbatim, paste it to the agent.
3. The agent runs its 6-step workflow: orient → plan → `/autoplan` the plan → build (TDD) →
   `pnpm verify` → `/ship` a PR. It opens a PR; it does not auto-merge.

`conductor.json` already boots each workspace's dev server on its own port (`runScriptMode:
concurrent`). `.env.local` copies in via `.worktreeinclude` — run `pnpm doctor` to confirm
Neon + provider keys.

## Run order (important)

**Wave 0 first, supervised, merge to `main`:** **W01** (contracts + schema freeze) and **W02**
(design system + app shell + navbar). These are the shared seams everything else builds against.
Merging them first is what makes the other 19 collision-free.

**Then fan out Waves 1–4 overnight** (each opens a PR; you integrate in the morning in
dependency order: catalog/engine → agent → UI → admin/booking/media → hardening).

| Wave                             | Workspaces                                                                                                                                                                                                                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **0 — Foundation**               | [W01 Contracts/Schema](./W01-foundation-contracts-data-model.md) · [W02 Design System + Navbar](./W02-design-system-app-shell-navbar.md)                                                                                                                                              |
| **1 — Core concierge**           | [W03 Engine](./W03-pricing-rules-engine.md) · [W04 Catalog](./W04-real-catalog-v2-seed.md) · [W05 Agent+Tools](./W05-concierge-agent-tools.md) · [W06 Chat UI](./W06-chat-ui-order-card.md) · [W07 Share+QR](./W07-shareable-class-plan-qr.md) · [W08 i18n](./W08-i18n-en-ro.md)      |
| **2 — Data & platform**          | [W09 RAG/Ingest](./W09-rag-ingestion-vendors-knowledge.md) · [W10 Admin/CRM](./W10-company-vendor-admin-crm.md) · [W11 Booking](./W11-booking-availability-system.md) · [W12 Magic Links](./W12-class-rep-magic-links.md) · [W13 Whitelabel](./W13-whitelabel-multi-event-theming.md) |
| **3 — Generative & multi-agent** | [W14 Venue Images 2D/3D](./W14-venue-image-studio.md) · [W15 Toca Designer](./W15-toca-designer-live-preview.md) · [W16 Multi-Agent](./W16-multi-agent-orchestration.md)                                                                                                              |
| **4 — Surface & ops**            | [W17 Landing](./W17-landing-marketing-page.md) · [W18 Testing/QA](./W18-testing-qa.md) · [W19 Security](./W19-security-hardening.md) · [W20 Perf/DB](./W20-performance-db-indexes-persistence.md) · [W21 Observability/CI/CD](./W21-observability-cicd-deploy.md)                     |

## The three rules every workspace obeys

1. **Frozen contracts.** Nobody edits `packages/contracts` after W01. Need a type? Append to
   `.context/contract-changes.md` and code against it locally; the integrator applies it.
2. **One owner per seam.** layout/navbar → W02 · chat route → W05 · middleware → W19 · DB
   migrations are numbered per band. Everything else is additive (new files/packages).
3. **The engine owns money.** Integer bani; `packages/core` is the only place a price is computed.
   Every other surface renders from `BookingSummary`.
