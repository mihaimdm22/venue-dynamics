# M3 — Confirm Order + Per-Session Cart

> **Computer B · Wave 2 · Depends: M2 (wired agent + tools) · Owns: `packages/ai/src/tools.ts` (`confirmOrder`) + `apps/web/src/components/concierge-client.tsx` + `apps/web/src/lib/store.ts`.**

> "Book it" actually completes: the AI-SDK-v6 human-approval handshake returns a real `bookingRef` (no stream stall), the confirmation builds the stateless `/order` share URL, every browser session gets its own cart, and the second-persona chip is gone for the demo. This is the demo climax.

## README

**Context.** `confirmOrder` (`packages/ai/src/tools.ts:161`) is declared `needsApproval: true`. In
AI SDK v6 that **halts the stream** awaiting an `addToolResult` the client never sends — there is
**no approval handler** in `concierge-client.tsx` (`useChat` from `@ai-sdk/react`), so "book it"
**stalls** and the demo dead-ends. Two more demo hazards live in the same client/store seam:
`concierge-client.tsx:10` hardcodes `const CHAT_ID = "demo"` and `store.ts` keys carts by `chatId`,
so a **second laptop/tab corrupts the on-stage cart**; and the client shows a second-persona chip
**"Personalize my cap"** (`concierge-client.tsx:49-57`) that dilutes the one hero number. The engine
already mints a deterministic `bookingRef` when `cart.confirmed` is true
(`packages/core/src/engine.ts` `bookingRef`), and the client already holds the live `BookingSummary`
(the `data-cart` part, read via `latestCartSummary(messages)`).

**Goal.** Make "approve" return a real `bookingRef` and a confirmation message (stream no longer
stalls); on confirm build the **stateless `/order` share URL** from the `BookingSummary` the client
holds; give every browser session its **own** cart via `crypto.randomUUID()`; and **remove the
second-persona chip** for the demo.

**Scope (you own these, exclusively):**

- `packages/ai/src/tools.ts` — **only** the `confirmOrder` tool (and its test). Leave the rest of
  M2's tool wiring untouched.
- `apps/web/src/components/concierge-client.tsx` — the approval handshake UI + share-URL surface +
  the chip removal.
- `apps/web/src/lib/store.ts` — per-session cart keying (cooperates with the per-session `chatId`).

**Out of scope / do NOT touch:** `packages/core` (**untouched** — the engine already returns
`bookingRef`; just drive `confirm`), the rest of `packages/ai` (M2 owns the other tools + the catalog
injection), the chat route, the order **page** itself and `share.ts` (M4 owns `apps/web/src/app/
order/**` + `lib/share.ts` — you only **build the URL string** `/order?d=<base64url>`; coordinate the
encoding shape with M4 so they match), `packages/contracts` (no change needed), `packages/ui`. If you
need the exact `encode()` from M4 and it isn't merged, inline a tiny `base64url(JSON.stringify(
summary))` and leave a `// M4 share.ts owns the canonical encoder` note so the integrator can dedupe.

**Deliverables.**

1. **`confirmOrder` completes** — wire the AI-SDK-v6 human-approval handshake in
   `concierge-client.tsx` (the v6 `addToolResult`/tool-approval path on `useChat`) so an **explicit
   "approve"** resolves the pending tool call, the engine sets `confirmed` and returns a real
   `bookingRef`, and the agent emits a confirmation message. **Verify the stream no longer stalls.**
   Keep `confirmOrder` as the single approval gate; only its `execute`/result wiring may change in
   `tools.ts` (do not touch M2's other tools).
2. **Stateless share URL** — on confirm, build `/order?d=<base64url(BookingSummary)>` from the
   summary the client already holds and surface it (a link / "share this plan" affordance) so M4's
   QR can render it. **Coordinate the encoding with M4** so `/order` decodes what you encode.
3. **Per-session cart** — replace the hardcoded `CHAT_ID = "demo"` with `crypto.randomUUID()` per
   browser session (generate once and reuse for the session, e.g. lazy-init in state /
   `sessionStorage`, SSR-safe — do not regenerate every render); `store.ts` keys by that id so two
   devices never share a cart.
4. **Remove the second-persona chip** — delete the "Personalize my cap" button
   (`concierge-client.tsx:49-57`); keep the single "Book my whole promotion" hero affordance.

**Definition of done.** Clicking "approve" returns a `bookingRef` + a confirmation message with **no
stream stall** (verified manually + in a client/tool test); the confirmation surfaces a working
`/order?d=…` URL whose encoding M4 decodes; each session has a distinct cart (two tabs don't bleed);
the second-persona chip is gone; `packages/core` untouched; `pnpm verify` green; `/qa` of the confirm
flow passes; PR open (not auto-merged).

**Rubric tie-in.** Working demo on real data **25%** (the "book it → ref" climax).

**Key references.** MASTER-PLAN Parts B (Lane SPINE M3, folds in M5 + the persona-chip cut), D (the
`concierge-client.tsx` + `store.ts` single-owner seam, item 3); design spec §4 (B1 M3, B2 order/QR),
§5 step 4 ("book it" → `bookingRef` + `/order?d=…` + QR); `packages/ai/src/tools.ts:161`
(`confirmOrder`, `needsApproval`), `apps/web/src/components/concierge-client.tsx` (`useChat`,
`CHAT_ID`, the chip, `latestCartSummary`), `apps/web/src/lib/store.ts`, `packages/core/src/engine.ts`
(`bookingRef` on `confirmed`). Coordinate the `/order?d=` encoding with **M4** (`apps/web/src/lib/
share.ts`). Depends on **M2** (the wired agent/tools).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Confirm + Session lane (M3) for the Apogee monorepo (demand side, Computer B). The app
ALREADY EXISTS — do NOT scaffold. Read, in order: CLAUDE.md, ARCHITECTURE.md,
docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md (design spec — §5 step 4 the
book-it loop), docs/workspaces/00-MASTER-PLAN.md (Parts B, D), docs/workspaces/M2-director-agent-db-
catalog.md (the wired agent you build on) and docs/workspaces/M4-shareable-plan-qr.md (the share-URL
encoder you must match), then packages/ai/src/tools.ts (confirmOrder, needsApproval at :161),
apps/web/src/components/concierge-client.tsx (useChat, CHAT_ID at :10, the "Personalize my cap" chip
at :49-57, latestCartSummary), apps/web/src/lib/store.ts, and packages/core/src/engine.ts (bookingRef
on confirmed). Confirm the installed AI SDK version's human-approval API before coding.

Restate, in one paragraph, your scope: you own packages/ai/src/tools.ts (ONLY confirmOrder),
apps/web/src/components/concierge-client.tsx, and apps/web/src/lib/store.ts. You do NOT touch
packages/core (the engine already returns bookingRef — just drive confirm), the rest of packages/ai
(M2 owns the other tools + catalog injection), the chat route, the order PAGE or lib/share.ts (M4
owns apps/web/src/app/order/** + lib/share.ts — you only build the /order?d=<base64url> URL STRING
and must match M4's encoding), packages/contracts, or packages/ui.

Goal: make "book it" actually complete and stop cross-session cart bleed.
(1) confirmOrder completes: wire the AI-SDK-v6 human-approval handshake in concierge-client.tsx (the
    v6 addToolResult / tool-approval path on useChat) so an explicit "approve" resolves the pending
    tool call, the engine sets confirmed and returns a real bookingRef, and the agent emits a
    confirmation message. VERIFY the stream no longer stalls. Keep confirmOrder as the single approval
    gate; only its execute/result wiring may change in tools.ts (do NOT touch M2's other tools).
(2) Stateless share URL: on confirm, build /order?d=<base64url(BookingSummary)> from the summary the
    client already holds (latestCartSummary) and surface it (a link / "share this plan") so M4's QR
    can render it. Coordinate the encoding with M4 so /order decodes what you encode; if M4's encode()
    isn't merged, inline base64url(JSON.stringify(summary)) with a "// M4 share.ts owns the canonical
    encoder" note.
(3) Per-session cart: replace CHAT_ID = "demo" with crypto.randomUUID() per browser session (generate
    ONCE and reuse — lazy state / sessionStorage, SSR-safe; do not regenerate each render); store.ts
    keys by that id so two devices never share a cart.
(4) Remove the second-persona chip ("Personalize my cap", :49-57); keep the single "Book my whole
    promotion" hero affordance.

Keep packages/core untouched. Money is integer bani; packages/core is the ONLY place prices compute.
Import only @venue/contracts + your lane's dirs + declared deps.

Workflow: (1) restate scope; (2) write your plan to docs/superpowers/specs/m3-plan.md; (3) run
/autoplan docs/superpowers/specs/m3-plan.md and apply approved decisions; (4) TDD — a client/tool
test that "approve" yields a bookingRef + a non-stalled stream, plus a store per-session-keying test;
implement to green; (5) verify: pnpm verify green (show output), then /qa the confirm flow (approve ->
ref -> share URL); (6) /ship a PR to main (not auto-merge). Cross-reference: M2 (the agent), M4 (the
/order?d= decoder), M1 (the engine bookingRef). Flag the encoding coordination with M4 in the PR.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned files; confirm the installed AI SDK version's human-approval handshake API and M4's `/order?d=` encoding shape.
2. **Plan** — `docs/superpowers/specs/m3-plan.md` (the approval handshake, the share-URL build, per-session `chatId` + `store.ts` keying, the chip removal).
3. **Review** — `/autoplan docs/superpowers/specs/m3-plan.md`; apply approved decisions.
4. **TDD** — write the confirm test (approve → `bookingRef`, no stall) + the per-session store-keying test first; implement to green.
5. **Verify** — `pnpm verify` green; `/qa` the confirm flow (approve → ref → `/order?d=…` URL); show evidence.
6. **Ship** — `/ship`; PR to `main` (not auto-merge); flag the `/order?d=` encoding coordination with M4.
