# W07 — Shareable Class Plan + QR

> **STATUS — audited 2026-06-06.** 🔨 **MVP-ACTIVE → M4.** Foundation exists; the demo gap is the active task.
> **Already built:** `packages/ui/src/class-plan-summary.tsx` (`ClassPlanSummary`) is the shared renderer, ready to reuse on the share page (I2).
> **Remaining for the demo (M4):** `apps/web/src/app/order/[id]/page.tsx` is still a STUB and no QR component/library exists anywhere — render the real plan + QR via a stateless URL-encode. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Parts B/C + the M4 prompt in Part E.

> **Wave 1 (parallel).** · **Depends on:** W01 (contracts), W02 (design system + shell) · **Blocks:** nothing.
> Wow #2 — a shareable, read-only class plan a parent committee can co-approve, with a single renderer that is the source of truth both in-chat and on the page.

## README

**Context.** `/order/[id]` renders the SAME `BookingSummary` via the SAME `<ClassPlanSummary>` formatter that W06's confirmed state uses. The critical invariant: `?lang=ro|en` flips presentation strings only — the numbers are byte-identical because they come from stored engine output, never recomputed. A QR code provides the physical hand-off moment on stage. `apps/web/src/app/order/[id]/page.tsx` already exists as a stub; extend it, do not scaffold.

**Goal.** A read-only shareable class-plan page + QR, plus the single shared summary renderer consumed by both the in-chat confirmed state (W06) and this page — one component, one artifact, always consistent.

**Scope (you own these, exclusively):**

- `apps/web/src/app/order/**` — the page, OG/metadata, print layout, not-found state.
- `apps/web/src/components/plan/**` — `<ClassPlanSummary>` (the shared renderer) + QR.

**Out of scope / do NOT touch:** the chat and its components (`components/chat/**` — W06 will import your `ClassPlanSummary`), the pricing engine (`packages/core` — W03), the app shell/navbar (`apps/web/src/app/layout.tsx` + `components/nav/**` + `components/shell/**` — W02), i18n string values (`apps/web/messages/**` — W08; consume keys, never hardcode copy), `packages/contracts` (FROZEN).

**Deliverables.**

1. Read-only `/order/[id]` page rendering a stored `BookingSummary` from the store/DB.
2. `<ClassPlanSummary>` — a single component that renders a `BookingSummary` identically for the in-chat confirmed state and this page (one component → one artifact).
3. A QR code (`qrcode.react`) to the share URL, shown on the page and available for the chat hand-off.
4. `?lang=ro|en` toggle that flips presentation only; assert the numbers are identical across locales in a test or assertion comment.
5. OG/metadata (`generateMetadata`) + a print-friendly layout (`@media print`).
6. Empty / not-found state.

**Definition of done.** A confirmed plan renders identically in-chat (via the imported `ClassPlanSummary`) and at `/order/[id]`; the QR scans to it; both locales render the same numbers; `pnpm verify` green; PR open.

**Rubric tie-in.** Solution 20% (creativity / shareable artifact) + Working demo 25%.

**Key references.** 10x plan §"Order/cart state and persistence across turns" + the Wow #2 entries; `DESIGN.md` (shared `ClassPlanSummary`); current `apps/web/src/app/order/[id]/page.tsx`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Shareable Class Plan + QR lane (W07) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W07-shareable-class-plan-qr.md,
the current apps/web/src/app/order/[id]/page.tsx, and the 10x-plan sections "Order/cart state and
persistence across turns" and the Wow #2 entries in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.
Also read DESIGN.md for the ClassPlanSummary shared renderer specification.

Your job: build the read-only /order/[id] class-plan page + QR and the single shared
<ClassPlanSummary> component. ClassPlanSummary must render a BookingSummary identically for the
in-chat confirmed state (W06 will import it from components/plan/) and for the /order/[id] page —
one component, one artifact, always consistent. Add a QR code (qrcode.react) to the share URL.
Implement ?lang=ro|en: it flips presentation strings only; assert the rendered numbers are identical
across locales. Add OG/metadata (generateMetadata) + a print-friendly layout. Add an empty /
not-found state.

You own ONLY: apps/web/src/app/order/**, apps/web/src/components/plan/**.
Do NOT touch: apps/web/src/components/chat/** (W06 — it imports your ClassPlanSummary),
packages/core (W03 — the engine), apps/web/src/app/layout.tsx + components/nav/** +
components/shell/** (W02), apps/web/messages/** (W08 — consume i18n keys, never hardcode copy),
packages/contracts (FROZEN — if you need a type, propose it in .context/contract-changes.md and use
a local type until it lands).
The app already exists — do NOT scaffold. Money is integer bani; render from BookingSummary only,
never recompute. Do not edit other lanes' files.

Workflow: (1) restate your scope + owned dirs; (2) write your implementation plan to
docs/superpowers/specs/w07-plan.md; (3) run /autoplan docs/superpowers/specs/w07-plan.md and apply
approved decisions; (4) build — ClassPlanSummary first (so W06 can import it), then the page, QR,
lang toggle, OG, print layout, not-found state; keep pnpm verify green; (5) verify the component
renders identically at /order/[id] and confirm the QR scans correctly; (6) run /ship to open a PR
to main with rubric notes (Solution 20% + Working demo 25%) and any contract-changes.md proposals
called out for the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs in one paragraph.
2. **Plan** — `docs/superpowers/specs/w07-plan.md` (`ClassPlanSummary` API, page data flow, QR integration, lang toggle invariant, OG/print checklist).
3. **Review** — `/autoplan docs/superpowers/specs/w07-plan.md`; apply approved decisions.
4. **Build** — `ClassPlanSummary` first (so W06 can integrate); then the page, QR, `?lang` toggle, `generateMetadata`, print CSS, not-found state; keep `pnpm verify` green.
5. **Verify** — confirm identical rendering at `/order/[id]` for both locales; scan the QR; `pnpm verify`.
6. **Ship** — `/ship`; PR to `main` with rubric tie-in and any `.context/contract-changes.md` proposals flagged for the integrator.
