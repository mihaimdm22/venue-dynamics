# W05 — Concierge Agent & Tools

> **STATUS — audited 2026-06-06.** 🔨 **MVP-ACTIVE → M2.** Foundation exists; the demo gap is the active task.
> **Already built:** `packages/ai/src/{concierge.ts,tools.ts,prompts.ts,provider.ts}` — a real OpenRouter tool-loop agent (`streamText` + `stepCountIs(8)`), 11 engine-routed tools, streaming data-cart, offline fallback (I2).
> **Remaining for the demo (M2):** wire the class-flow budget/artist tools to the real engine + threshold coaching — `tools.ts:132 optimizeForBudget` still uses a LOCAL tier loop (`// I4 drop-in seam`), not `engine.optimizeForBudget`; `fitArtistsSchema` exists (`contracts/src/index.ts:98`) but no `fitArtists` tool. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Parts B/C + the M2 prompt in Part E.

> **Wave 1 (parallel; owns the chat route seam).** · **Depends on:** W01 (contracts + tool Zod schemas), W03 (engine), W04 (catalog ids) · **Blocks:** W06 (real chat UI route), W16 (orchestration hooks).
> The differentiator: a real ToolLoopAgent that assembles the right package through conversation, where every number comes from the engine and the model cannot invent a price.

## README

**Context.** `apps/web/src/app/api/chat/route.ts` is today a keyword stub.
`packages/ai` is the agent lane: provider factory, persona detection, typed tools, system prompts,
and the RAG retrieval interface. The core invariant — _LLM proposes, the deterministic engine
disposes_ — lives in this lane's tool `execute()` implementations: every mutation calls
`packages/core`, returns a recomputed `MutationResult`, and streams back a reconciled
`BookingSummary`. This lane owns the route seam alone; the chat UI (W06) renders what it emits.

**Goal.** A real conversational concierge for both personas (class rep and individual graduate)
where the model selects via typed tools, every number comes from `packages/core`, and the AI SDK
streams a reconciled data-cart part after each mutation.

**Scope (you own these, exclusively):**

- `packages/ai/src/**` — `concierge.ts`, `tools.ts`, `prompts.ts`, `provider.ts`, `index.ts`,
  plus a `rag.ts` retrieval interface.
- `apps/web/src/app/api/chat/route.ts` — the sole chat API route.

**Out of scope / do NOT touch:** engine math (`packages/core` — W03; call it, never replicate it),
catalog data (`packages/catalog` — W04), chat UI components (`components/chat/**` — W06),
`packages/contracts` (W01 — tool Zod `inputSchema`s come from there; propose additions via
`.context/contract-changes.md`), the RAG ingest pipeline (`apps/scraper/**` — W09; call
`searchKnowledge()`, do not build ingestion), any admin route, any other lane's files.

**Deliverables.**

1. **Provider factory** (`provider.ts`) — Vercel AI Gateway client with a `providerOptions.gateway`
   `models` fallback array; `LLMok AMBASADA26` via `createOpenAICompatible`; model IDs fetched
   from the Gateway `/v1/models` endpoint at startup, never hardcoded. Export a `getModel()`
   helper that returns the first healthy model from the fallback list.
2. **ToolLoopAgent** (`concierge.ts`) — `stopWhen: stepCountIs(8)`; system prompt encoding:
   detected persona, infer-don't-ask rule, propose-a-tiered-package after 2–3 turns, grounding
   (numbers are fixed by catalog — never invent), locale rule (reply in the user's language;
   formal _dumneavoastră_ in RO; amounts always formatted by `packages/core`'s `formatMoney`).
   Business rules are NOT in the prompt — they live in the tested engine.
3. **Typed tools** (`tools.ts`) — each `execute()` calls the engine and returns the recomputed
   `MutationResult`. Full set:
   - `setPersona`, `setClassSize`, `setEducationLevel`
   - `selectPackageTier` (BASE | EXPERT | VIP)
   - `setOutdoor`
   - `selectVenue`
   - `addEntertainment`
   - `fitArtists(budgetPerGrad)` — calls `packages/core`'s `fitArtists()`
   - `pickPhotoLocation`
   - `designToca`
   - `optimizeForBudget` — calls `packages/core`'s `optimizeForBudget()`
   - `getOrderSummary`
   - `confirmOrder` (`needsApproval: true`)
   - Legacy: `addItem`, `removeItem`, `setQuantity`, `setGuestCount`, `selectBundle`,
     `setCeremonyDate`, `applyDiscountCode`

   Each `inputSchema` references `z.enum` of catalog IDs from `@venue/contracts` so the model
   cannot invent items.

4. **Persona detection** (`prompts.ts`) — infer persona from the opening message using
   `Output.choice`; route to the class-rep or individual flow without asking.
5. **Route** (`apps/web/src/app/api/chat/route.ts`) — returns `toUIMessageStreamResponse` with a
   stable `{ type: 'data-cart', id: 'cart', data: BookingSummary }` part overwritten after each
   mutation. Streaming-safe persistence: save on `onFinish`, un-awaited `consumeStream`,
   `validateUIMessages` on reload.
6. **Version hygiene throughout** — `inputSchema` (not `parameters`), `stopWhen` (not `maxSteps`),
   `Output.object` (not `generateObject`), `toUIMessageStreamResponse`, `DefaultChatTransport`.
   Verify these against the installed AI SDK version before coding.
7. **Mock-model tool-selection tests** — use `MockLanguageModelV2` + `simulateReadableStream` from
   `ai/test`; cover: EN happy path end-to-end, RO happy path, EN↔RO code-switch with a mid-chat
   budget pivot, over-cap guard (artist fee exceeds budget ceiling). Tests live in
   `packages/ai/src/*.test.ts`.

**Definition of done.** A real end-to-end chat turn drives the engine and streams a reconciled
cart (verified in tests + manual run); tool-selection tests green; provider fallback verified by
killing the primary model; `pnpm verify` green; PR open.

**Rubric tie-in.** Solution & Innovation 20% + Working demo 25%.

**Key references.** 10x plan §"Agent loop and the tool set", §"Provider strategy",
§"Streaming, useChat, and Generative UI", §0.5 G (new tools) in
`docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md`; current
`packages/ai/src/*` and `apps/web/src/app/api/chat/route.ts`; `packages/contracts/src/index.ts`
(tool Zod schemas).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Concierge Agent & Tools lane (W05) for the Apogee monorepo. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W05-concierge-agent-tools.md,
the current packages/ai/src/* and apps/web/src/app/api/chat/route.ts, then packages/contracts/src/
index.ts (tool schemas), packages/core/src/engine.ts (what you call), and 10x-plan sections
§"Agent loop and the tool set", §"Provider strategy", §"Streaming, useChat, and Generative UI",
and §0.5 G in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: build the real AI SDK conversational concierge for both personas (class rep and
individual graduate). The invariant is: LLM proposes, the deterministic engine disposes — your
tool execute() functions call packages/core and return the recomputed MutationResult; the model
never does arithmetic.

Deliverables:
(1) provider.ts — Vercel AI Gateway client, providerOptions.gateway.models fallback array,
LLMok AMBASADA26 via createOpenAICompatible, model ids from Gateway /v1/models (never hardcoded),
getModel() helper returning first healthy model.

(2) concierge.ts — ToolLoopAgent with stopWhen: stepCountIs(8). System prompt: detected persona,
infer-don't-ask, propose-a-tiered-package after 2-3 turns, grounding (numbers fixed by catalog),
locale rule (user's language, formal dumneavoastră in RO, formatMoney for amounts). Business rules
stay in the engine, not the prompt.

(3) tools.ts — full typed tool set, each execute() calls the engine and returns MutationResult:
setPersona, setClassSize, setEducationLevel, selectPackageTier(BASE|EXPERT|VIP), setOutdoor,
selectVenue, addEntertainment, fitArtists(budgetPerGrad), pickPhotoLocation, designToca,
optimizeForBudget, getOrderSummary, confirmOrder (needsApproval: true), plus legacy addItem /
removeItem / setQuantity / setGuestCount / selectBundle / setCeremonyDate / applyDiscountCode.
Every inputSchema uses z.enum of catalog IDs from @venue/contracts so the model cannot invent items.

(4) prompts.ts — persona detection from opening message via Output.choice.

(5) rag.ts — searchKnowledge() stub/interface (W09 implements ingestion; you only call it).

(6) apps/web/src/app/api/chat/route.ts — toUIMessageStreamResponse with a stable
{type:'data-cart', id:'cart', data: BookingSummary} part overwritten after each mutation;
streaming-safe persistence: save on onFinish, un-awaited consumeStream, validateUIMessages on
reload.

(7) Mock-model tests (MockLanguageModelV2 + simulateReadableStream from ai/test): EN happy path,
RO happy path, EN<->RO code-switch with mid-chat budget pivot, over-cap guard.

Version hygiene: use inputSchema (not parameters), stopWhen (not maxSteps), Output.object (not
generateObject), toUIMessageStreamResponse, DefaultChatTransport. Check installed AI SDK version
before writing any API calls.

Anti-merge-hell rules:
- packages/contracts is FROZEN — if you need a new type or tool schema, append the proposal to
  .context/contract-changes.md and use a local type until W01 applies it.
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init).
- Do not edit packages/core (call it), packages/catalog (import ids), the chat UI (W06 owns
  components/chat/**), the RAG ingest pipeline (W09 owns apps/scraper/**), or any other lane.
- Money is integer bani and packages/core is the ONLY place prices compute — your tools call it.
- Import only @venue/contracts + your lane's dirs + declared deps.

Workflow: (1) restate your scope in one paragraph; (2) write your implementation plan to
docs/superpowers/specs/w05-plan.md; (3) run /autoplan docs/superpowers/specs/w05-plan.md and
apply approved decisions; (4) write mock-model tests FIRST (TDD), then implement until green;
(5) verify: tests green, provider fallback verified by killing primary, pnpm verify green — show
evidence; (6) run /ship to open a PR to main. Call out any contract-change proposals in your PR
description for the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned files; confirm the AI SDK version and Gateway model IDs you depend on.
2. **Plan** — `docs/superpowers/specs/w05-plan.md` (provider setup, tool set, persona detection, streaming shape, test cases).
3. **Review** — `/autoplan docs/superpowers/specs/w05-plan.md`; apply approved decisions.
4. **TDD** — write mock-model tool-selection tests first (`MockLanguageModelV2` + `simulateReadableStream`); implement to green.
5. **Verify** — all tool-selection tests green; provider fallback verified by killing primary; `pnpm verify` green; show evidence.
6. **Ship** — `/ship`; PR to `main`. List any `.context/contract-changes.md` proposals for the integrator.
