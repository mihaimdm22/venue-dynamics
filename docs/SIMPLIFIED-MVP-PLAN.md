# Apogee — Simplified Hackathon MVP Plan (finish TODAY)

> **Replaces, for today only:** the 21-workspace master plan (`docs/workspaces/00-MASTER-PLAN.md`)
> and the per-lane `/autoplan` + contract-change ceremony. Those stay as the post-hackathon
> backlog. This file is the single source of truth for what ships before the demo.
>
> **Demo decisions (locked):** Core loop + Admin bookings view · Live LLM **with deterministic
> fallback** · **3–4 parallel workspaces.**

---

## 1. The only thing that matters: the demo loop

One sentence the judges remember:

> A class rep types _"liceu, 180 graduates, VIP outdoor + banquet + afterparty"_ → the AI builds
> a priced class plan live (every number from the engine, never the model) → they hit **Confirm** →
> a shareable `/order/[id]` page with a QR appears → it shows up in the **Admin** bookings table.

That loop, on **real Star Global catalog data**, hits the highest-weighted rubric lines (Working
demo on real data 25% · Solution 20% · Tech 15%). Everything not on that loop is cut for today.

---

## 2. Reality check — what's ALREADY built (do not rebuild)

| Piece                                                                                                 | State   | Evidence                                       |
| ----------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------- |
| Pricing/rules engine (integer bani, golden tests)                                                     | ✅ done | `packages/core`                                |
| Frozen contracts + Zod tool schemas                                                                   | ✅ done | `packages/contracts`                           |
| Real catalog (2025 Star Global)                                                                       | ✅ done | `packages/catalog`                             |
| AI agent: **live LLM (OpenRouter/LLMok) + deterministic offline fallback**, streaming, 11 typed tools | ✅ done | `packages/ai/src/concierge.ts`, `provider.ts`  |
| Concierge chat UI: `useChat`, streaming, **live cart card**, quick-reply chips                        | ✅ done | `apps/web/src/components/concierge-client.tsx` |
| Marketing landing                                                                                     | ✅ done | `apps/web/src/app/(marketing)`                 |
| Security headers, rate limit, env validation                                                          | ✅ done | I6                                             |
| Vitest harness + coverage gate                                                                        | ✅ done | I7                                             |

**You are ~80% of the way to the demo loop.** The remaining work is small and listed below.

---

## 3. The gaps (this is the entire build for today)

1. **Confirm → persist.** `confirmOrder` returns a summary but persists nothing. Need: mint a
   booking ref (`SGA-XXXX`), store the `BookingSummary` snapshot.
2. **`/order/[id]` share page.** Currently a text stub. Render the persisted snapshot via
   `@venue/ui` `ClassPlanSummary` + a **QR code**.
3. **Admin = bookings.** `/admin` currently lists the catalog. Switch it to list **confirmed
   bookings** (the company/vendor side of the story).
4. **Confirm CTA in the chat.** No button wires the cart to the confirm action + route to the
   share page.
5. **Stage reliability.** `error.tsx`, `not-found.tsx`, `loading.tsx`, `/api/health`, and a
   **live→offline degrade** so a flaky network on stage can never white-screen the demo.

That's it. No booking engine, no magic links, no whitelabel, no 2D/3D render, no toca preview,
no multi-agent, no RAG ingestion, no admin CRM. All backlog.

---

## 4. The four simplifications you asked for

### 4a. Processes — from 6-step gauntlet to 3 steps

**Drop** the per-lane `/orient → plan → /autoplan → TDD → verify → /ship` loop and the
`.context/contract-changes.md` proposal queue. Today there is one integrator (you), so:

> **Build → `pnpm verify` (typecheck+lint+test) → smoke the loop in the browser → commit.**

Conventional Commits + a green `pnpm verify` are the only gates. Industry-standard, fast.

### 4b. APIs — keep it at ONE (+1 optional)

- **`/api/chat`** — the concierge endpoint. Already built. **Keep.**
- **`/api/health`** — trivial 200 for the deploy/canary story. **Optional, nice-to-have.**
- **Confirm uses a Next.js Server Action, not a new REST route.** No new API surface. This is the
  modern App Router default and avoids a client/route round-trip you'd have to test.

### 4c. Database — from 14 tables to effectively ZERO for the demo

The engine prices from the **in-code catalog** (`packages/catalog`), not from DB tables. The
demo runs on the **in-memory store** (`apps/web/src/lib/store.ts`) in a single long-lived
`next dev` / serverless process — `ARCHITECTURE.md` already blesses this path.

- **Demo path:** extend `store.ts` with an in-memory `bookings` map. **0 DB tables touched.**
- **If you want Neon persistence** (optional, only if a judge asks about durability): write only
  the **`bookings`** table. The other 13 (`items`, `packages`, `venues`, `artists`,
  `photo_locations`, `discount_rules`, `thresholds`, `vendors`, `ingestion_runs`, `classes`,
  `booking_lines`, `users`, `rag_chunks`) are **not on the demo path** — leave them in the schema,
  just don't depend on them. **Do not spend time deleting tables**; the win is not building on them.

### 4d. UI — exactly four routes

`/` (landing ✅) · `/concierge` (✅, add Confirm CTA) · `/order/[id]` (finish) · `/admin` (switch to
bookings). No new route groups. Use the existing Tailwind setup — **do not init shadcn today.**

---

## 5. The shared contract (so 4 agents don't collide)

Everyone codes against this one interface. Lane A owns the implementation; B/C/D import it.

```ts
// apps/web/src/lib/store.ts  (Lane A extends this file)
export interface BookingRecord {
  id: string; // booking ref, e.g. "SGA-7F3K"
  summary: BookingSummary; // from @venue/contracts — the engine snapshot, source of truth
  locale: "en" | "ro";
  createdAt: number; // Date.now()
}
export function saveBooking(summary: BookingSummary, locale?: "en" | "ro"): BookingRecord; // mints id
export function getBooking(id: string): BookingRecord | undefined;
export function listBookings(): BookingRecord[]; // newest first
```

```ts
// apps/web/src/app/(class)/concierge/actions.ts  (Lane A creates; Lane D calls)
"use server";
export async function confirmPlan(
  summary: BookingSummary,
  locale: "en" | "ro",
): Promise<{ id: string }>;
```

**Rule:** two agents never edit the same file. Footprints below are disjoint. Land **Lane A first**
(~15 min) so B/C/D have the real interface; or fan out all four now, coding against the signatures
above and rebasing onto A.

---

## 6. The 4 parallel workspaces

| Lane                                    | Owns (exclusive files)                                                                                            | Depends on     | Rubric                     |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------- | -------------------------- |
| **A — Persist + Confirm**               | `apps/web/src/lib/store.ts`, `apps/web/src/app/(class)/concierge/actions.ts`                                      | — (land first) | Working demo 25%           |
| **B — Order share page + QR**           | `apps/web/src/app/order/**`                                                                                       | A (interface)  | Solution 20%               |
| **C — Admin bookings + reliability**    | `apps/web/src/app/(admin)/**`, `apps/web/src/app/{error,not-found,loading}.tsx`, `apps/web/src/app/api/health/**` | A (interface)  | Feasibility 10% / Tech 15% |
| **D — Confirm CTA + resilience + demo** | `apps/web/src/components/concierge-client.tsx`, `packages/ai/src/concierge.ts`, `docs/DEMO-SCRIPT.md`             | A (action)     | Pitch 10%                  |

Definition of done (every lane): `pnpm verify` green · only owned files changed · loop works in the
browser · commit with a Conventional Commit message.

---

## 7. Paste-ready prompts (one per workspace)

> Each agent: read `CLAUDE.md`, `ARCHITECTURE.md`, and **this file** (`docs/SIMPLIFIED-MVP-PLAN.md`)
> first. Money is integer bani; `packages/core` is the only place prices compute; render money only
> from `BookingSummary`. Touch ONLY your lane's files. Keep `pnpm verify` green. Commit when done.

### Lane A — Persistence + Confirm action

```
You are Lane A of the Apogee hackathon MVP. Read docs/SIMPLIFIED-MVP-PLAN.md §5.
Goal: persist confirmed bookings and expose a confirm Server Action.

1. Extend apps/web/src/lib/store.ts with an in-memory bookings Map and implement exactly the
   BookingRecord interface + saveBooking / getBooking / listBookings from §5. saveBooking mints a
   ref like "SGA-" + 4 base32 chars (uppercase, no ambiguous chars), stores the BookingSummary
   snapshot verbatim, returns the record.
2. Create apps/web/src/app/(class)/concierge/actions.ts with a "use server" confirmPlan(summary,
   locale) that calls saveBooking and returns { id }. Validate the summary with the contracts Zod
   shape if one exists; otherwise a minimal guard (has total, lines).
3. Unit-test store.ts (mint format, round-trip get, list ordering) in apps/web/src/lib/store.test.ts.
Do NOT touch the order page, admin page, concierge-client, or packages/ai. Keep pnpm verify green.
```

### Lane B — Order share page + QR

```
You are Lane B of the Apogee hackathon MVP. Read docs/SIMPLIFIED-MVP-PLAN.md §5.
Goal: turn apps/web/src/app/order/[id]/page.tsx (currently a stub) into the real shareable plan.

1. Server component: await params, getBooking(id) from apps/web/src/lib/store.ts. If missing,
   call notFound().
2. Render the persisted snapshot with ClassPlanSummary from @venue/ui (locale from the record).
   Money comes only from the stored BookingSummary — never recompute.
3. Generate a QR code for the page's own absolute URL. Add the `qrcode` npm package to apps/web,
   generate a data URL server-side, render it as <img alt="Scan to open this class plan">.
4. Add a "Confirmed" header with the booking ref and a copy-link affordance.
5. Test apps/web/src/app/order/[id]/page.test.tsx: known id renders total + ref; unknown id 404s.
Own ONLY apps/web/src/app/order/**. Code against the §5 store interface. Keep pnpm verify green.
```

### Lane C — Admin bookings + stage reliability

```
You are Lane C of the Apogee hackathon MVP. Read docs/SIMPLIFIED-MVP-PLAN.md §5.
Goal: make /admin show confirmed bookings, and add reliability files so the demo never white-screens.

1. Rewrite apps/web/src/app/(admin)/admin/page.tsx to list listBookings() from
   apps/web/src/lib/store.ts: ref, created time, class size, total RON, status — newest first,
   each row links to /order/[id]. Empty state: "No bookings yet." Keep the existing APP_PASSWORD gate.
2. Add apps/web/src/app/error.tsx, not-found.tsx, loading.tsx (small, branded, friendly copy).
3. Add apps/web/src/app/api/health/route.ts → 200 { ok: true } (DB ping only if DATABASE_URL set).
4. Update apps/web/src/app/(admin)/admin/page.test.tsx for the bookings table.
Own ONLY (admin)/**, the three app-level reliability files, and api/health/**. Keep pnpm verify green.
```

### Lane D — Confirm CTA + live/offline resilience + demo prep

```
You are Lane D of the Apogee hackathon MVP. Read docs/SIMPLIFIED-MVP-PLAN.md §5.
Goal: let the user confirm from chat, harden the live→offline path, and prep the demo.

1. In apps/web/src/components/concierge-client.tsx add a "Confirm plan" button that appears when a
   cart summary exists. On click, call the confirmPlan(summary, locale) Server Action from
   (class)/concierge/actions.ts and router.push(`/order/${id}`). Disable while busy.
2. In packages/ai/src/concierge.ts, when a live provider call errors (auth/5xx/timeout), DEGRADE to
   offlineConciergeTurn for that turn instead of only emitting an error string — so a flaky stage
   network still produces a priced plan. Keep existing tests green; add one for the degrade path.
3. Write docs/DEMO-SCRIPT.md: the exact 90-second click-path, the 2–3 prompts to type (must show a
   BASE/EXPERT/VIP tier + threshold unlock at 150/200), the fallback talking point, and the env keys
   needed (OPENROUTER_API_KEY with budget, or AI_PROVIDER=llmok with a funded LLMOK_API_KEY).
Own ONLY concierge-client.tsx, packages/ai/src/concierge.ts, docs/DEMO-SCRIPT.md. Keep pnpm verify green.
```

---

## 8. Integration & timeline (single integrator = you)

1. **T+0:** Land **Lane A** (~15 min, supervised) → push to the integration branch. Now B/C/D have
   the real interface.
2. **T+15:** Fan out **B, C, D** in parallel workspaces. They open PRs.
3. **Merge order:** A → B → C → D. After each merge run `pnpm verify`; the golden pricing tests are
   the gate that catches any cross-lane money drift.
4. **Final 30 min:** `pnpm --filter @venue/web dev`, walk the demo script end-to-end twice (once with
   the live key, once with the key unset to prove the offline fallback), fix only what's on the loop.

**Reliability rules for the live demo:** set `OPENROUTER_API_KEY` with real budget (the bundled
LLMok key returned `budget_exceeded`); rehearse with the network off to confirm the offline path;
keep `/order/[id]` data in the single long-lived dev process (no DB dependency on stage).

---

## 9. Explicitly cut today (post-hackathon backlog — see `docs/workspaces/`)

Booking/availability engine (W11) · class-rep magic links (W12) · whitelabel/multi-event (W13) ·
venue 2D/3D image studio (W14) · toca live preview (W15) · multi-agent orchestration (W16) ·
RAG ingestion + vendor admin CRM (W09/W10) · individual-graduate flow · DB-backed catalog ·
shadcn migration · Neon branch-per-PR · observability/Sentry. None of these are on the demo loop.

```

```
