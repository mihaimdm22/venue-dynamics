# I2 — AI: OpenRouter + Vercel AI SDK (agent + tools)

> **Initial 8 (independent — run now).** · **Depends on:** `main` only · **Independent of:** the other 7.
> The AI layer: OpenRouter as the provider, driven through the Vercel AI SDK, with a typed-tool
> agent loop wired to the engine interface and streamed to the client.

## README

**Context.** `packages/ai` owns the agent, tools, prompts, provider, and the RAG retrieval
interface; `apps/web/src/app/api/chat/route.ts` is the streaming route (today a keyword stub). This
lane sets up the AI layer the right way: **OpenRouter** through the **Vercel AI SDK** (`ai` +
`@openrouter/ai-sdk-provider`), a `ToolLoopAgent` whose typed tools call the **existing** engine
interface (never compute money), and a reconciled live-cart stream part. It is self-contained: it
codes against the engine + catalog **stubs on `main`** so it compiles and tests green alone; I4's
richer engine and I1's richer catalog are drop-in at merge.

**Goal.** A working concierge turn end-to-end on OpenRouter: model converses → selects via typed
tools → each tool calls the engine → the route streams a reconciled cart — with deterministic
mock-model tests so it never depends on a live key in CI.

**Scope (you own these, exclusively):**

- `packages/ai/**` — `provider.ts`, `concierge.ts`, `tools.ts`, `prompts.ts`, `rag.ts` (retrieval
  interface), `index.ts`.
- `apps/web/src/app/api/chat/route.ts` — the streaming agent route (single owner).
- The `OPENROUTER_API_KEY` (+ optional model env) NAMES added to `.env.example` (additive only).

**Out of scope / do NOT touch:** the engine math (`packages/core` — I4; call its interface, never do
arithmetic on money), catalog data (`packages/catalog` — I1; read-only), `packages/contracts` (use
existing frozen tool schemas; keep new types local to `packages/ai`), the chat **UI** (a later wave —
you expose the route + types, not the React), `env.ts` validation (I6), the RAG **ingestion**
pipeline (a later wave — you build the retrieval interface; it degrades gracefully if `rag_chunks`
is empty).

**Deliverables.**

1. **Provider factory** (`provider.ts`) — `createOpenRouter({ apiKey: env.OPENROUTER_API_KEY })`
   from `@openrouter/ai-sdk-provider`, exposing a default chat model plus a small **model fallback
   list** (e.g. an Anthropic, an OpenAI, and a Google model routed via OpenRouter). Model ids are
   env-overridable, not hardcoded magic. One place owns provider config; the rest of the app is
   provider-agnostic through the `ai` SDK.
2. **Agent loop** (`concierge.ts`) — a `ToolLoopAgent` / `streamText` with `stopWhen:
stepCountIs(8)`; system prompt (`prompts.ts`) encodes persona, infer-don't-ask, propose-a-tiered-
   package, grounding, and the locale rule (reply in the user's language; formal _dumneavoastră_ in
   RO; numbers are fixed by the catalog). **Business rules are NOT in the prompt** — they live in the
   engine.
3. **Typed tools** (`tools.ts`) — each `tool()` uses `inputSchema` (Zod) referencing `z.enum` of
   catalog ids so the model can't invent an item; each `execute()` calls the **engine interface** and
   returns the recomputed `MutationResult`. Cover the current cart flow: `searchCatalog`, `addItem`,
   `removeItem`, `setQuantity`, `setGuestCount`, `selectBundle`, `setCeremonyDate`, `setBudget`,
   `optimizeForBudget`, `getOrderSummary`, `confirmOrder` (`needsApproval: true`). (Class-scale tools
   are a backlog fast-follow.)
4. **Route** (`route.ts`) — `toUIMessageStreamResponse()` with a stable `{ type:'data-cart',
id:'cart', data: BookingSummary }` part overwritten after each mutation; streaming-safe
   persistence (save on `onFinish`, un-awaited `consumeStream()`, `validateUIMessages()` on reload).
5. **RAG retrieval interface** (`rag.ts`) — a `searchKnowledge(query)` that calls the db helper if
   present and returns grounded snippets, **degrading to empty** when `rag_chunks` is unseeded (so it
   compiles + runs without I1). Ingestion is a later lane.
6. **Version hygiene** — `inputSchema` (not `parameters`), `stopWhen: stepCountIs` (not `maxSteps`),
   `generateText` + `Output.object`/`Output.choice` (not `generateObject`), `toUIMessageStreamResponse`
   (not `toDataStreamResponse`), `DefaultChatTransport` + `sendMessage` on any client helper.
7. **Real, ≥90%-coverage tests** — `MockLanguageModelV2` + `simulateReadableStream` from `ai/test`:
   assert the agent picks the right tools on scripted transcripts (happy path, an edge case, a
   budget pivot), that every tool routes through the engine, and that the route emits a `data-cart`
   part. Add a tiny live smoke (skipped without `OPENROUTER_API_KEY`) to prove the real provider wires
   up. No fake assertions — verify tool inputs/outputs and the streamed parts.

**Definition of done.** A concierge turn runs end-to-end against the engine interface and streams a
reconciled cart; tool-selection + route tests pass deterministically with a mock model; OpenRouter
provider wires up (live smoke green with a key, skipped without); `packages/ai` at **≥90% real
coverage**; `pnpm verify` green; PR open. Compiles + tests pass **without** any other lane.

**Rubric tie-in.** Solution & Innovation 20% + Working demo 25% + Tech 15%.

**Key references.** 10x plan §"Agent loop and the tool set", §"Streaming, useChat, and Generative
UI", §"Structured output", §"Evals/tests"; the reference repo pattern (`sussur` uses
`@openrouter/ai-sdk-provider`); `TODOS.md` "Lane B"; current `packages/ai/src/*` + `apps/web/src/app/api/chat/route.ts`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the AI lane (I2) for the Apogee monorepo — one of 8 INDEPENDENT initial workspaces. Read,
in order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md (the "REVISION" + locked-
stack section), docs/workspaces/initial-8/I2-ai-openrouter-vercel-aisdk.md, TODOS.md, the current
packages/ai/src/* + apps/web/src/app/api/chat/route.ts + packages/core/src/engine.ts (the interface
you call), and 10x-plan sections "Agent loop and the tool set", "Streaming, useChat, and Generative
UI", and "Evals/tests for correctness".

Your job: build the AI layer with OpenRouter through the Vercel AI SDK (the `ai` package +
@openrouter/ai-sdk-provider). Deliver: a provider factory (createOpenRouter, env-driven, with a
model fallback list); a ToolLoopAgent (stopWhen: stepCountIs(8)) whose system prompt holds persona/
strategy/grounding/locale but NOT business rules; typed tools whose inputSchema references z.enum of
catalog ids and whose execute() calls the ENGINE interface and returns MutationResult (model never
computes money); the streaming route returning toUIMessageStreamResponse with a stable data-cart
part; and a searchKnowledge RAG interface that degrades to empty when rag_chunks is unseeded.

Use AI SDK current idioms: inputSchema, stopWhen, Output.object/Output.choice, toUIMessageStreamResponse,
DefaultChatTransport. OpenRouter is THE provider (the old LLMok/Gateway wording is superseded).

Independence + anti-merge-hell rules:
- Build on main only. Code against the EXISTING engine + catalog stubs (+ inline fixtures) so you
  compile and test green alone — I4's engine and I1's catalog are drop-in at merge.
- Do NOT edit packages/contracts (use existing tool schemas; keep new types local to packages/ai),
  packages/core (I4), packages/catalog (I1), env.ts (I6), or any chat UI. Add only OPENROUTER_API_KEY
  (+ optional model) NAMES to .env.example. The app already exists — do NOT scaffold.
- Money is integer bani; packages/core is the ONLY place prices compute. Never do math on money here.

Testing (REAL, >=90% coverage — no fake tests): MockLanguageModelV2 + simulateReadableStream from
ai/test; assert correct tool selection on scripted transcripts, that every tool routes through the
engine, and that the route streams a data-cart part. Add a live smoke that SKIPS without OPENROUTER_API_KEY.

Workflow: (1) restate scope + list owned files; (2) write docs/superpowers/specs/i2-plan.md; (3) run
/autoplan docs/superpowers/specs/i2-plan.md and apply decisions; (4) TDD — write mock-model tool-
selection + route tests first, then implement to green; (5) `pnpm verify` + coverage >=90% on
packages/ai (+ the route); (6) /ship a PR to main. Compile + pass with zero dependency on the other 7.
```

## Workflow

1. **Orient** — read the docs + current `packages/ai` + the engine interface; restate scope.
2. **Plan** — `docs/superpowers/specs/i2-plan.md` (provider, agent, tools→engine, route, RAG iface, tests).
3. **Review** — `/autoplan docs/superpowers/specs/i2-plan.md`; apply decisions.
4. **TDD** — mock-model tool-selection + route `data-cart` tests first; implement to green; live smoke skips without a key.
5. **Verify** — `pnpm verify`; coverage ≥90% (real) on `packages/ai` + the route.
6. **Ship** — `/ship`; PR to `main`. Note the `OPENROUTER_*` vars added for I6/I8.
