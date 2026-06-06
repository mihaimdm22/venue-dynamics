# C2 — QA + Full-Loop Demo Script — Plan

**Lane:** C2 (cross wave, lands last). **Owns:** `e2e/**`, `playwright.config.ts`, `docs/DEMO-SCRIPT.md`.

## Scope (one paragraph)

I insure the live two-sided demo end-to-end and write the 90-second narration. I **drive** the
app's surfaces in a browser and assert; I do **not** reimplement other lanes' feature code
(engine `packages/core`, agents `packages/ai` + `api/chat/route.ts`, DB/`loadCatalog`
`packages/db`, extraction A1, admin UI A2, concierge/order route bodies B1/B2). The axe-contrast
fix is a **token** change only. `packages/contracts` is FROZEN. e2e stays deterministic, offline,
key-free (model mocked at the network edge; PGlite seed for data).

## Reality check (decided 2026-06-06)

The `c2` branch is based on `main`. The **supply-side surfaces** the full-loop e2e must drive —
admin **upload → extract → publish** (lanes A1/A2), DB-backed concierge quote and
`confirmOrder` → `/order` + QR (F1/B1/B2/M1–M4) — **do not exist on any branch yet** (`/admin` is
a read-only catalog table; `/order/[id]` is a stub). So a fully-green full-loop e2e cannot pass
today. **Decision (user):** ship the achievable parts now and land `full-loop.spec.ts` in a
**guarded / `test.fixme`** form that documents and is ready to run the moment the deps land.

## Deliverables & approach

### 1. `e2e/full-loop.spec.ts` — the full loop (guarded until deps land)

- Drives, in order: admin **upload PDF → extract → review → publish** → director `/concierge`
  quoted **from the published catalog** → builds the **GC-R1** 150-grad plan (liceu, EXPERT,
  outdoor, 150, banquet, afterparty; **live band INCLUDED ≥150**) → **"book it"** (`confirmOrder`)
  → `/order` + QR.
- Runs on the **seeded PGlite** (`pnpm db:reset:local`, offline, key-free) with the chat model
  mocked at the edge (extend `e2e/fixtures/mock-chat.ts`; add an admin/extract fixture as needed).
- **Guard:** wrapped so it does not red the suite while the supply surfaces are absent
  (`test.fixme` + a capability probe), with a header comment explaining exactly which lanes unblock
  it and how to flip it on. Includes the **pre-seed fallback note** as a comment (deliverable #4).
- Also: harden the demand-half specs (`demo`, `landing`, `a11y`) so they stay green and assert the
  canonical numbers where the mock already supplies them.

### 2. Axe color-contrast fix + baseline shrink

- `/concierge`: the empty-state hint now uses `text-muted-foreground` (`--apg-fg-muted #5a6488` on
  white ≈ 5.8:1) — the `text-zinc-400` in the baseline comment is **stale**; verify it already
  passes and **remove `/concierge` from `KNOWN_BASELINE`**.
- `/` (marketing landing): `--text-mute: #7d749b` fails on `--surface`/`--bg-2` (≈4.16–4.44:1).
  Bump the token to ≥4.5:1 on the worst (lightest) surface background — a **token-only** change in
  `apogee-landing.css`. Verify with axe, then **remove `/` from `KNOWN_BASELINE`**. Route the
  visual delta via `/design-review`; coordinate with the C1/marketing owner in the PR.
- Confirm `e2e/a11y.spec.ts` passes with an **empty** baseline; the per-run baseline log lines
  disappear.

### 3. `docs/DEMO-SCRIPT.md` — 90-sec narration (exact Part C numbers)

- 150 grads EXPERT+outdoor+banquet+afterparty = **890 RON/grad → 133,500 RON**;
  **live band INCLUDED at 150** (coach beat: "you just crossed 150 — the live band is INCLUDED, +0");
  **+Antonia (€7,500) = 250 RON/grad → 1,140 RON/grad → 171,000 RON**;
  **200-grad bump → national artist INCLUDED** (INNA €22,000 = 550 RON/grad).
- Narrate the two-sided arc: upload PDF → live catalog → publish → director quoted → 150-grad plan
  → coach beat → book it → `/order` + QR.

### 4. Pre-seed fallback note

- In `DEMO-SCRIPT.md` **and** as a comment in `full-loop.spec.ts`: the PGlite catalog is
  **pre-seeded** (`pnpm db:reset:local` from `knowledge/`), so the catalog is always populated. The
  live "upload & extract one PDF" is a **moment on top of** the seed; if a live parse wobbles on
  stage, the seeded catalog still drives the director demo, and the e2e exercises the **seeded
  path** so it never depends on a live extraction.

## Verify

- `pnpm verify` green (typecheck + lint + coverage).
- `pnpm e2e` green: demand-half + a11y with the **empty** baseline; full-loop guarded (not red).
- Show output. `/ship` → PR to `main` (not auto-merged); note the baseline shrink + any
  `playwright.config.ts`/env change for the integrator.
