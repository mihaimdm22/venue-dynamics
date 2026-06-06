# W11 — Booking & Availability System

> **STATUS — audited 2026-06-06.** ⛔ **CUT from the demo MVP** (backlog; brief retained). No availability/lifecycle engine and no transactional persistence exist; double-booking prevention is unimplemented. Deferred.
> **Already built:** not started — no `packages/booking`, no `Booking`/`BookingSlot` schema or `txDb` driver in the repo.
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F. Revisit post-demo.

> **Wave 2 (parallel).** · **Depends on:** W01 (Booking/BookingSlot base schema + txDb driver) · **Blocks:** nothing.
> A pure availability + lifecycle engine plus transactional persistence — one booking source of truth, double-booking structurally prevented.

## README

**Context.** The screenshot calls out "Sistem booking (double booking, open booking, manage the
booking)" and "one db pt booking". Today the monorepo has no booking engine — just the schema
stubs W01 will add. This workspace delivers the engine as a new pure package (`packages/booking`,
additive, no shared file touched) plus a booking-management UI in admin. The critical
architectural detail: confirmed bookings are transactional writes (Neon WebSocket driver
`txDb()`), because `neon-http` has no transaction support (noted in the /autoplan review).
Idempotency on `chatId+summaryHash` prevents a retry from double-creating a booking. Double-booking
prevention is structural: a unique constraint + a conflict-check function, not advisory locks.

**Goal.** A booking engine that prevents double-booking, supports open/held bookings with expiry,
and manages the full lifecycle (hold → confirm → cancel/reschedule), with transactional persistence
and a management UI — all from one Neon booking source of truth.

**Scope (you own these, exclusively):**

- `packages/booking/**` — NEW package (purely additive; `pnpm-workspace.yaml` already globs
  `packages/*`, so no shared file edit is needed)
- `apps/web/src/app/(admin)/admin/bookings/**` — the booking-management UI
- Migrations in band **`0020-0024`** (booking-specific tables, indexes, constraints beyond W01's base)

**Out of scope / do NOT touch:** pricing (W03 owns `packages/core` — prices come from there, call
`computeClassPlan` / `BookingSummary`; never compute money here), the rest of the admin UI (W10
owns `apps/web/src/app/(admin)/**` except your `/bookings` sub-tree), `packages/db/src/schema.ts`
(W01 owns `Booking`/`BookingSlot` base tables — ADD booking-specific migrations in your band only),
`packages/contracts` (W01 — propose additions via `.context/contract-changes.md`), any other
`apps/web` page or component outside your admin sub-tree.

**Deliverables.**

1. **`packages/booking` pure functions** — slot availability check; double-booking prevention
   (no two `confirmed` bookings for the same `venueId+slotId`; enforced by both a DB unique
   constraint in your migration band and a pre-check function that returns a typed
   `ConflictResult`); open-booking (hold with a TTL/expiry); full lifecycle transitions:
   `hold → confirm`, `hold → expired`, `confirmed → cancelled`, `confirmed → rescheduled`;
   conflict detection returns `Conflict[]`, never throws.
2. **Transactional writes** — all booking mutations use `txDb()` (the Neon WebSocket driver)
   so a booking record + its N line-items commit in one transaction; idempotent confirm keyed
   by `chatId+summaryHash` so retries cannot double-create; the http `db()` driver is used for
   reads only.
3. **Booking-management UI** — `apps/web/src/app/(admin)/admin/bookings/**`: calendar/list view
   of all bookings with status; detail page (summary, line items, contact); actions: confirm,
   cancel, reschedule (with new slot picker); status-change toasts.
4. **ONE Neon booking source of truth** — all booking state lives in Neon (`bookings` +
   `booking_slots` + `booking_lines` tables); no secondary store, no in-memory state leaking
   across requests.
5. **Unit tests** — proving: (a) double-booking is structurally blocked (two concurrent confirms
   for the same slot; one succeeds, one returns `ConflictResult`); (b) holds expire after TTL
   and the slot becomes available again; (c) idempotent confirm on same `chatId+summaryHash`
   returns the existing booking without creating a duplicate.

**Definition of done.** `packages/booking` unit tests green (double-booking blocked, holds expire,
idempotent confirm); admin can list, confirm, cancel, and reschedule bookings; all writes are
transactional via `txDb()`; `pnpm verify` green; PR open.

**Rubric tie-in.** Solution & Innovation 20% (structural double-booking prevention, open-booking
lifecycle) + Tech & Architecture 15% (transactional writes, one source of truth, idempotency).

**Key references.** The screenshot (booking system / double booking / open booking / one booking db);
10x plan §"Order/cart state and persistence" (transactional writes, driver split, idempotency key)
and the /autoplan review note on `neon-http` having no transactions in
`docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md`; W01's `Booking` and
`BookingSlot` schema (the base shapes your migrations extend); `packages/db/src/client.ts`
(the `db()` / `txDb()` driver split — use `txDb()` for all writes); `packages/core` for
`BookingSummary` (prices come from there, never re-derived here).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Booking & Availability System lane (W11) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W11-booking-availability-system.md,
packages/db/src/schema.ts (for Booking/BookingSlot base shapes), packages/db/src/client.ts (for the
db()/txDb() driver split), and @venue/contracts for the Booking, BookingSlot, and BookingSummary types.
Also read the 10x plan sections "Order/cart state and persistence" and the /autoplan review note on
neon-http having no transactions in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: create the NEW packages/booking package with pure functions for slot availability,
double-booking prevention, open-booking (hold + expiry), lifecycle transitions (hold → confirm →
cancel/reschedule), conflict detection, and idempotent confirm (chatId+summaryHash key). All booking
mutations use txDb() (Neon WebSocket driver) for transactional writes — neon-http has no transactions.
Also build the booking-management UI in apps/web/src/app/(admin)/admin/bookings/**. ONE Neon booking
source of truth.

Anti-merge-hell rules:
- packages/contracts is FROZEN — if you need a type change, append it to .context/contract-changes.md
  and use a local type until it lands.
- The app already exists — do NOT scaffold (no create-next-app, no shadcn init). packages/booking is
  a new additive package; pnpm-workspace.yaml already globs packages/*, so no shared file edit is needed.
- Do not edit packages/db/src/schema.ts (W01 owns Booking/BookingSlot base tables — add migrations in
  your band 0020-0024 only).
- Do not edit apps/web/src/app/(admin)/** except your own sub-tree at admin/bookings/** (W10 owns the rest).
- Do not edit apps/web/src/app/layout.tsx or components/{nav,shell}/** (W02).
- Money is integer bani; packages/core is the ONLY place prices compute — receive a BookingSummary
  from the caller, never re-derive prices here.
- New DB migrations go in your allotted band: 0020-0024.

Workflow: (1) orient — restate your scope and owned dirs in one paragraph; (2) write an implementation
plan to docs/superpowers/specs/w11-plan.md; (3) run /autoplan docs/superpowers/specs/w11-plan.md and
apply the approved decisions; (4) TDD — write unit tests proving double-booking is blocked and holds
expire FIRST, then implement to green; keep pnpm verify green throughout; (5) verify — pnpm --filter
@venue/booking test green; admin booking UI exercises confirm/cancel/reschedule; pnpm verify green;
(6) run /ship to open a PR to main, calling out any .context/contract-changes.md proposals for the
integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs (`packages/booking/**`, `apps/web/src/app/(admin)/admin/bookings/**`, migrations `0020-0024`).
2. **Plan** — `docs/superpowers/specs/w11-plan.md` (package API, conflict model, lifecycle FSM, transaction strategy, UI pages).
3. **Review** — `/autoplan docs/superpowers/specs/w11-plan.md`; apply approved decisions.
4. **TDD** — golden unit tests first (double-booking blocked, hold expiry, idempotent confirm); implement to green; `pnpm verify` green.
5. **Verify** — `pnpm --filter @venue/booking test` green; exercise admin booking UI; confirm all writes use `txDb()`; `pnpm verify` green.
6. **Ship** — `/ship`; PR to `main`, noting the structural double-booking guarantee and any `.context/contract-changes.md` proposals.
