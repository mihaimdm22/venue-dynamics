# M4 — Shareable Plan + QR

> **Computer B · parallel (no spine dependency) · Depends: none · Owns: `apps/web/src/app/order/**`+ new`apps/web/src/lib/share.ts`+ the`qrcode` dependency.\*\*

> A real shareable class plan, fully offline: the `BookingSummary` is encoded into `/order?d=<base64url>`, rendered with `@venue/ui` `ClassPlanSummary`, and shown as a QR a judge can scan from their phone. The landing "View sample class plan" CTA resolves to a real encoded sample instead of dead-ending.

## README

**Context.** `apps/web/src/app/order/[id]/page.tsx` is a **stub** that says "Lane B loads booking
{id} from Neon" — it renders nothing real, and the landing "View sample class plan" CTA dead-ends on
it. **QR is promised in 3 places, built in 0.** The reusable card already exists:
`packages/ui` exports `ClassPlanSummary` (`packages/ui/src/class-plan-summary.tsx`), which the
concierge already renders from a `BookingSummary`. The chosen design (MASTER-PLAN Part B, SURFACE
M4; design spec §4 B2) is **stateless**: the client holds the `BookingSummary`; encode it into the
URL — **zero DB**, works on a judge's phone offline. `lib/share.ts` and the `qrcode` dependency do
not exist yet.

**Goal.** Build the stateless shareable plan: `encode(summary) → base64url` / `decode()`,
an `/order` route that reads `?d=`, decodes, and renders `@venue/ui` `ClassPlanSummary` + a QR of
the current share URL; and fix the landing CTA to a real encoded sample. **No spine dependency** —
build against a hardcoded sample `BookingSummary`.

**Scope (you own these, exclusively):**

- `apps/web/src/app/order/**` — the `/order` route (read `?d=`; the existing `[id]/page.tsx` stub
  becomes real or is superseded by an `?d=` query route — keep the path the landing CTA targets
  working), `layout.tsx`, and the order tests.
- **new** `apps/web/src/lib/share.ts` — `encode(summary: BookingSummary) → string` and `decode(s:
string) → BookingSummary | null`, with a **version tag** and a **size guard**.
- The **`qrcode`** dependency (add it to `apps/web`'s `package.json`).
- The landing "View sample class plan" CTA target (make it resolve to a real encoded sample) — touch
  **only** that CTA's href/sample wiring, not the rest of the landing.

**Out of scope / do NOT touch:** `packages/core` (none of this computes money — you **render** a
`BookingSummary`), the chat route, `concierge-client.tsx` / `store.ts` (M3 builds the share URL on
the concierge side; agree on the **same `encode` shape** so M3's `/order?d=…` decodes here — M4 owns
the canonical `share.ts` encoder), `packages/ai`, `packages/contracts` (the `BookingSummary` shape is
frozen and sufficient — no change), `packages/ui` internals (import and render `ClassPlanSummary`;
don't edit it). Build against a **hardcoded sample** `BookingSummary` — you do not depend on M1/M2/M3.

**Coordinate with M3.** M4 owns the canonical `encode`/`decode` in `share.ts`; M3 imports it (or
matches the exact shape) to build `/order?d=…` on confirm. Keep the encoding stable and versioned so
both sides agree.

**Deliverables.**

1. **`share.ts`** — `encode(summary: BookingSummary): string` (JSON → base64url, with a short
   **version tag** so a future shape change is detectable) and `decode(s: string): BookingSummary |
null` (reject bad/oversized input → `null`, never throw). A **size guard** (URLs have practical
   limits) — cap the encoded length and degrade gracefully if exceeded.
2. **`/order` route** — read `?d=` (and keep the `/order/[id]` path the landing CTA targets resolving
   — decode `?d=` there or redirect), `decode()` the summary, and render `@venue/ui`
   `ClassPlanSummary` in **EN**. On a missing/invalid `d`, render a friendly empty state (never a
   crash or a white screen).
3. **QR** — add the `qrcode` dependency; render a QR of the **current share URL** so a judge can scan
   the plan onto their phone. Keep it offline (no remote QR service).
4. **Landing CTA** — make "View sample class plan" resolve to a **real encoded sample** (a hardcoded
   sample `BookingSummary` → `encode()` → `/order?d=…`) so it never dead-ends.

**Tests (TDD).** `encode`/`decode` round-trip (a sample `BookingSummary` survives intact); `decode`
of garbage/oversized input → `null`; `/order` renders the **itemized plan + the per-graduate line**
from a decoded sample; the empty-state path renders without throwing.

**Definition of done.** `encode`/`decode` round-trip green; `/order?d=…` renders the itemized
`ClassPlanSummary` + a QR, offline, on a phone-sized viewport; an invalid `d` degrades gracefully;
the landing CTA opens a real sample plan; `packages/core` and the chat seam untouched; `pnpm verify`
green; `/qa /order` passes; PR open (not auto-merged).

**Rubric tie-in.** Solution & Innovation **20%** (the stateless, offline, scan-to-phone share).

**Key references.** MASTER-PLAN Parts B (Lane SURFACE M4, stateless design), D (item 4: `order/**` +
`lib/share.ts` are additive, no spine dep); design spec §4 (B2), §5 step 4 (`/order?d=…` + QR);
`apps/web/src/app/order/[id]/page.tsx` (the stub), `packages/ui/src/class-plan-summary.tsx` (reuse
`ClassPlanSummary`), `packages/contracts/src/index.ts` (`BookingSummary` shape). Coordinate the
`encode`/`decode` shape with **M3** (`concierge-client.tsx` builds `/order?d=…` on confirm). The old
brief `docs/workspaces/W07-shareable-class-plan-qr.md` has additional scope context.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Share + QR lane (M4) for the Apogee monorepo (demand side, Computer B). The app ALREADY
EXISTS — do NOT scaffold. Read, in order: CLAUDE.md, ARCHITECTURE.md,
docs/superpowers/specs/2026-06-06-two-sided-admin-concierge-design.md (design spec — §4 B2, §5 step
4), docs/workspaces/00-MASTER-PLAN.md (Parts B, D), docs/workspaces/M3-confirm-order-session-cart.md
(M3 builds /order?d=… on confirm and must match YOUR encoder), the old brief
docs/workspaces/W07-shareable-class-plan-qr.md (extra context), then apps/web/src/app/order/[id]/
page.tsx (the stub), packages/ui/src/class-plan-summary.tsx (reuse ClassPlanSummary), and
packages/contracts/src/index.ts (the BookingSummary shape).

Restate, in one paragraph, your scope: you own apps/web/src/app/order/**, the NEW
apps/web/src/lib/share.ts, the qrcode dependency, and ONLY the landing "View sample class plan" CTA's
sample wiring. You do NOT touch packages/core (you render a BookingSummary, you don't compute money),
the chat route, concierge-client.tsx / store.ts (M3 — but agree on the SAME encode shape; M4 owns the
canonical share.ts encoder), packages/ai, packages/contracts (BookingSummary is frozen and
sufficient), or packages/ui internals. Build against a HARDCODED sample BookingSummary — no spine
dependency.

Goal: a real shareable class plan with a QR, fully offline.
(1) NEW apps/web/src/lib/share.ts: encode(summary: BookingSummary) -> base64url string (JSON ->
    base64url, with a short version tag), and decode(s) -> BookingSummary | null (reject bad/oversized
    input -> null, never throw). Add a size guard (cap encoded length; degrade gracefully).
(2) /order route: read ?d= (keep the /order/[id] path the landing CTA targets resolving — decode ?d=
    there or redirect), decode() the summary, render @venue/ui ClassPlanSummary in EN. On missing/
    invalid d, render a friendly empty state (never a crash/white screen).
(3) QR: add the qrcode dep; render a QR of the current share URL so a judge can scan the plan onto
    their phone. Offline only (no remote QR service).
(4) Landing CTA: make "View sample class plan" resolve to a real encoded sample (hardcoded sample
    BookingSummary -> encode() -> /order?d=…) so it never dead-ends.

Tests (TDD, write first): encode/decode round-trip (a sample BookingSummary survives intact); decode
of garbage/oversized -> null; /order renders the itemized plan + the per-graduate line from a decoded
sample; the empty-state path renders without throwing.

Money is integer bani; packages/core is the ONLY place prices compute (you only RENDER a
BookingSummary). Import only @venue/contracts + @venue/ui + your lane's dirs + declared deps (qrcode).

Workflow: (1) restate scope; (2) write your plan to docs/superpowers/specs/m4-plan.md; (3) run
/autoplan docs/superpowers/specs/m4-plan.md and apply approved decisions; (4) TDD — encode/decode
round-trip + /order render tests first, then implement to green; (5) verify: pnpm verify green (show
output), then /qa /order (render + QR + invalid-d empty state) on a phone-sized viewport; (6) /ship a
PR to main (not auto-merge). Cross-reference: M3 (matches your encoder), M1 (the BookingSummary the
engine produces). Flag the encode/decode coordination with M3 in the PR.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned files; pin the canonical `encode`/`decode` shape (M3 must match it).
2. **Plan** — `docs/superpowers/specs/m4-plan.md` (`share.ts` encode/decode + version tag + size guard, the `/order` `?d=` route, the QR, the landing sample CTA).
3. **Review** — `/autoplan docs/superpowers/specs/m4-plan.md`; apply approved decisions.
4. **TDD** — write encode/decode round-trip + `/order` render tests first (against a hardcoded sample `BookingSummary`); implement to green.
5. **Verify** — `pnpm verify` green; `/qa /order` (render + QR + invalid-`d` empty state) on a phone viewport; show evidence.
6. **Ship** — `/ship`; PR to `main` (not auto-merge); flag the `encode`/`decode` coordination with M3.
