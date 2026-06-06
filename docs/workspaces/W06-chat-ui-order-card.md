# W06 — Chat UI & Generative Order Card

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I2, pulled forward). This brief's scope is built and on `main`.
> **Evidence:** `apps/web/src/components/concierge-client.tsx` — `useChat` + `DefaultChatTransport` + live `ClassPlanSummary` from the `data-cart` stream part (via `lib/cart-stream`).
> **Demo gap:** → M3 (confirm-flow handshake + per-session cart) — that gap is M3's; the chat UI itself is done. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 1 (parallel).** · **Depends on:** W01 (contracts), W02 (design system + shell) · **Blocks:** nothing (integrates with W05).
> The live order-builder card is where correctness becomes self-evident to judges — the chat narrates deltas, the card is the source of truth.

## README

**Context.** The concierge surface is the headline demo moment. `apps/web/src/components/concierge-client.tsx` is the existing keyword stub that needs to be refactored into a fully state-machined chat + generative order card. Build against **static UIMessage fixtures** containing a `data-cart` part first — W05 owns `api/chat/route.ts` and must not be blocked; swap to the real route at integration. The design tokens, shared components, and app shell are owned by W02; this lane plugs into them, never rewrites them.

**Goal.** A streaming concierge chat + a live generative order card rendering the `data-cart` `BookingSummary`, with the full chat/cart state machine and accessibility.

**Scope (you own these, exclusively):**

- `apps/web/src/components/chat/**` — `ChatPanel`, `OrderBuilderCard`, `ConfirmDialog`, `QuickReplyChips`; refactor the existing `apps/web/src/components/concierge-client.tsx` into here.
- `apps/web/src/app/(class)/concierge/**` — the page that mounts the chat.
- `apps/web/src/app/(class)/layout.tsx` — the `(class)` route-group layout.

**Out of scope / do NOT touch:** `apps/web/src/app/api/chat/route.ts` (W05 owns it — build against a mock `UIMessage` stream with a `data-cart` part), the app shell/navbar (`apps/web/src/app/layout.tsx` + `components/nav/**` + `components/shell/**` — W02), `apps/web/src/app/order/**` (W07), i18n string values (W08 — consume keys, don't hardcode copy), prices (render from `BookingSummary` only, never recompute).

**Deliverables.**

1. `useChat` + `DefaultChatTransport` + `sendMessage` (local `useState` for input).
2. `<OrderBuilderCard>` renders the `data-cart` `BookingSummary` and overwrites in place via stable id; animates line items in/out; shows the RON total with EUR alongside; surfaces discount/threshold badges.
3. Transient per-tool affordances that guard on `part.state` (`input-streaming` → `input-available` → `output-available`).
4. `<QuickReplyChips>` (headcount, tier, yes/no upsell, language toggle, confirm).
5. `<ConfirmDialog>` for the `needsApproval` gate.
6. The full chat/cart state machine from `DESIGN.md`: empty (starter chips), sending/streaming (thinking), optimistic cart mutation, budget-swap, rule-block coaching, confirm gate, confirmed (+ QR handoff to `/order/[id]`).
7. Accessibility: `role="log"` + `aria-live="polite"` on the stream, labeled controls, keyboard-navigable chips, WCAG contrast.
8. Static `UIMessage` fixtures containing a `data-cart` part so the page runs fully without W05.

**Definition of done.** The `/concierge` page renders the chat + live card from fixtures, every state is reachable, a11y pass, `pnpm verify` green, PR open.

**Rubric tie-in.** Solution 20% + Working demo 25% + Pitch 10%.

**Key references.** 10x plan §"Streaming, useChat, and Generative UI (the live order-builder)" + §"Conversation & UX Design"; `DESIGN.md` (the state machine); current `apps/web/src/components/concierge-client.tsx` + `apps/web/src/app/(class)/concierge/page.tsx`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Chat UI & Generative Order Card lane (W06) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W06-chat-ui-order-card.md,
the current apps/web/src/components/concierge-client.tsx and apps/web/src/app/(class)/concierge/page.tsx,
and the 10x-plan sections "Streaming, useChat, and Generative UI (the live order-builder)" and
"Conversation & UX Design" in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.
Also read DESIGN.md for the full chat/cart state machine.

Your job: build the streaming concierge chat + live generative order card for the /concierge page.
Refactor the existing concierge-client.tsx stub into the namespaced components/chat/** folder:
ChatPanel, OrderBuilderCard (renders BookingSummary, animates line-item deltas, shows RON + EUR,
threshold/discount badges), ConfirmDialog (needsApproval gate), QuickReplyChips (headcount, tier,
yes/no upsell, language toggle, confirm). Wire useChat + DefaultChatTransport + sendMessage.
Implement the full state machine from DESIGN.md (empty → sending/streaming → optimistic mutation →
budget-swap → rule-block coaching → confirm gate → confirmed + QR handoff to /order/[id]).
Add transient per-tool affordances guarded on part.state. Accessibility: role="log" +
aria-live="polite" on the stream, labeled controls, keyboard-navigable chips, WCAG contrast.
Ship static UIMessage fixtures with a data-cart part so the page runs entirely without W05.

You own ONLY: apps/web/src/components/chat/**, apps/web/src/app/(class)/concierge/**,
apps/web/src/app/(class)/layout.tsx.
Do NOT touch: apps/web/src/app/api/chat/route.ts (W05 — build against fixture mock instead),
apps/web/src/app/layout.tsx + components/nav/** + components/shell/** (W02 — plug into the shell,
never edit it), apps/web/src/app/order/** (W07), i18n message values (W08 — consume existing keys
only, never hardcode copy), packages/contracts (FROZEN — if you need a type, propose it in
.context/contract-changes.md and use a local type until it lands).
The app already exists — do NOT scaffold. Money is integer bani; render prices from BookingSummary
only, never recompute. Do not edit other lanes' files.

Workflow: (1) restate your scope + owned dirs; (2) write your implementation plan to
docs/superpowers/specs/w06-plan.md; (3) run /autoplan docs/superpowers/specs/w06-plan.md and apply
approved decisions; (4) build — fixtures first, then state machine, then accessibility pass; keep
pnpm verify green; (5) verify every state is reachable from the fixture-driven page, run /qa on the
concierge surface, confirm a11y; (6) run /ship to open a PR to main with rubric notes (Solution 20%
+ Working demo 25% + Pitch 10%) and any contract-changes.md proposals called out for the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs in one paragraph.
2. **Plan** — `docs/superpowers/specs/w06-plan.md` (state machine states, component tree, fixture shape, a11y checklist).
3. **Review** — `/autoplan docs/superpowers/specs/w06-plan.md`; apply approved decisions.
4. **Build** — static fixtures first; then `OrderBuilderCard` + animations; then state machine; then a11y pass; keep `pnpm verify` green.
5. **Verify** — walk every chat state from the fixture-driven page; `/qa` the concierge surface; confirm WCAG contrast + keyboard nav.
6. **Ship** — `/ship`; PR to `main` with rubric tie-in and any `.context/contract-changes.md` proposals flagged for the integrator.
