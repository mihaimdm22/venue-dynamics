# W16 — Multi-Agent Orchestration

> **STATUS — audited 2026-06-06.** ⛔ **CUT from the demo MVP** (backlog; brief retained). Single-agent W05 concierge is the safe default; fan-out/gather adds no demo value yet.
> **Already built:** not started — no `packages/orchestrator` exists.
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F. Revisit post-demo.

> **Wave 3 (parallel).** · **Depends on:** W01 (contracts), W05 (concierge agent interface) · **Blocks:** nothing.
> A deterministic fan-out/gather harness that W05's concierge can opt into, leaving single-agent as the default safe path.

## README

**Context.** The screenshot's "Multiple agents pt generarea rasp (paralel)" describes a pattern where specialized sub-agents — catalog-grounding, budget-optimizer, photo-location, artist-fit, translator — run in parallel and their outputs are synthesized into one coherent response. This improves response quality and latency on complex multi-topic turns. Sub-agents are still subject to the inviolable rule: no agent computes prices; all money routes through `packages/core`.

**Goal.** A NEW `packages/orchestrator` providing `orchestrate(turnContext) → response` — a deterministic fan-out over focused sub-agents with parallel execution, timeouts, and a synthesizer — that W05's concierge can opt into on complex turns while single-agent remains the default.

**Scope (you own these, exclusively):**

- `packages/orchestrator/**` — NEW package, purely additive; pnpm-workspace globs `packages/*` so no shared file needs editing.

**Out of scope / do NOT touch:** the main concierge agent and its route (`packages/ai/**`, `apps/web/src/app/api/chat/route.ts` — W05 owns these; you provide an interface it can call, you do NOT edit those files), the pricing engine (`packages/core` — W03), `packages/contracts` (W01 — propose any type additions via `.context/contract-changes.md`).

**Deliverables.**

1. NEW `packages/orchestrator` with a deterministic fan-out over named specialized sub-agents (catalog-grounding, budget-optimizer, photo-location, artist-fit, translator), each defined as a focused prompt + a scoped tool subset, run in parallel with per-agent timeouts.
2. A synthesizer that merges sub-agent outputs into one coherent response, with a documented merge strategy (no hallucinated synthesis of numbers).
3. Hard guarantee that every sub-agent tool call routes through the engine — no sub-agent does arithmetic on money; all price results come from `packages/core` tool calls.
4. Guardrails: configurable max concurrency, a cost cap (max total tokens / provider calls per orchestration), and a clean fallback to single-agent on any sub-agent error or timeout.
5. A clean, pure opt-in interface `orchestrate(turnContext: TurnContext): Promise<OrchestratedResponse>` that W05 can call optionally; mock-model unit tests proving the fan-out selects the right sub-agents, runs them in parallel, and merges correctly.
6. The single-agent path in W05 remains the default — this is opt-in only; the orchestrator does not replace or wrap the existing agent path.

**Definition of done.** The orchestrator runs N sub-agents in parallel on a complex turn and synthesizes one answer; mock-model tests are green; the fallback to single-agent on error/timeout is tested; the opt-in interface is documented for W05; `pnpm verify` green; PR open.

**Rubric tie-in.** Tech & Architecture 15% + Solution & Innovation 20%.

**Key references.** The screenshot (multiple parallel agents label); 10x plan §"Agent loop and the tool set" (tool routing, no agent computes prices); W05's concierge interface (study it — you provide a peer interface, not a replacement).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Multi-Agent Orchestration lane (W16) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W16-multi-agent-orchestration.md,
packages/contracts/src/index.ts, and packages/ai/src/* (the W05 concierge agent — study its
interface, tool list, and TurnContext shape, but do NOT edit it). Then read 10x plan §"Agent loop
and the tool set" in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: create NEW packages/orchestrator exporting orchestrate(turnContext) => response, with a
deterministic fan-out over specialized sub-agents (catalog-grounding, budget-optimizer,
photo-location, artist-fit, translator), each a focused prompt + scoped tool subset, run in
parallel with timeouts. Build a synthesizer that merges sub-agent outputs into one coherent
response. Every sub-agent tool call must route through packages/core — no sub-agent does arithmetic
on money (integer bani; packages/core is the ONLY place prices compute). Add guardrails: max
concurrency, a cost cap, and a fallback to single-agent on error or timeout. Write mock-model
tests proving fan-out, parallel execution, and merge. Keep the interface opt-in for W05 — the
single-agent path stays the default.

You own ONLY packages/orchestrator/**. This is a NEW package — do NOT scaffold the app (it already
exists), do NOT run shadcn init or create-next-app. Import @venue/contracts and your own package
only; do not edit packages/contracts — if you need a type, append a proposal to
.context/contract-changes.md and use a local type until it lands. Do not touch packages/ai or
api/chat/route.ts (W05 owns those — you provide an interface it can call, never edit it). Do not
touch packages/core (W03). Money is integer bani and packages/core is the ONLY place prices
compute — no sub-agent does price arithmetic.

Workflow: (1) restate your scope; (2) write docs/superpowers/specs/w16-plan.md; (3) run /autoplan
docs/superpowers/specs/w16-plan.md and apply approved decisions; (4) implement with mock-model
tests first — fan-out selection, parallel execution, synthesis, fallback; (5) pnpm verify green;
(6) /ship a PR to main, documenting the orchestrate() interface and how W05 can opt in.
```

## Workflow

1. **Orient** — read the docs; restate scope; study W05's `TurnContext` and tool-call shape (read-only — do not edit).
2. **Plan** — `docs/superpowers/specs/w16-plan.md` (sub-agent definitions, fan-out/gather algorithm, synthesizer strategy, guardrails, the opt-in interface contract for W05).
3. **Review** — `/autoplan docs/superpowers/specs/w16-plan.md`; apply approved decisions.
4. **TDD** — mock-model tests first: fan-out selects correct sub-agents, parallel execution under timeout, synthesis merges without arithmetic, fallback on error; implement to green.
5. **Verify** — `pnpm --filter @venue/orchestrator test`; `pnpm verify`; confirm no sub-agent touches money arithmetic.
6. **Ship** — `/ship`; PR to `main`, document the `orchestrate()` opt-in interface and note what W05 must do to call it.
