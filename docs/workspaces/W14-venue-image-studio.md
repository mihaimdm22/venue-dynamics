# W14 — Venue Image Studio (2D + 3D)

> **STATUS — audited 2026-06-06.** ✨ **STRETCH → S1** (Computer-B upside; cherry-picked only if green). Not built yet — no `packages/media` exists.
> **Already built:** not started.
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part E STRETCH template. The core demo does not depend on this.

> **Wave 3 (parallel).** · **Depends on:** W01 (contracts) · **Blocks:** W15 (toca uses the media adapter).
> The generative-visual layer: async venue 2D floor/seating plans and 3D renders, behind one deterministic interface, never on the critical path.

## README

**Context.** The screenshot's "Generator de imagini cu locațiile (plan 2d + imagine 3d)" and "GEMINI - imagini" are the brief for this lane. Given a `{venue, headcount, tier, theme}` spec, Apogee must generate a 2D schematic seating/floor plan and a 3D rendered room visualisation. These images are creativity/visual wow, not pricing; they must stay entirely off the request critical path — async execution, a cache keyed by spec hash, and pre-cached hero assets for the demo.

**Goal.** A NEW `packages/media` exposing `generateVenue2D(spec)` and `generateVenue3D(spec)` behind one provider interface, with adapters for Higgsfield and Gemini/Google image gen, deterministic prompt builders, a single cache store, and graceful stubs when keys are absent.

**Scope (you own these, exclusively):**

- `packages/media/**` — NEW package, purely additive; pnpm-workspace globs `packages/*` so no shared file needs editing.

**Out of scope / do NOT touch:** the toca preview UI (`components/toca/**`, `(class)/toca/**` — W15 owns that and calls your adapter), the concierge agent route (`packages/ai/**`, `api/chat/route.ts` — W05), `packages/contracts` (W01 — propose any type additions via `.context/contract-changes.md`), any `apps/web` page.

**Deliverables.**

1. NEW `packages/media` exporting `generateVenue2D(spec: VenueImageSpec)` and `generateVenue3D(spec: VenueImageSpec)` behind a single `ImageProvider` interface, with concrete adapters for Higgsfield and Gemini/Google image gen, env-gated by their respective API key env vars.
2. Deterministic prompt builders from a `{ venue, headcount, tier, theme }` spec: 2D prompt targets a schematic seating/floor plan; 3D prompt targets a rendered room view — both reference the canonical Apogee brand direction from `brand/`.
3. Result caching keyed by a stable spec hash (one shared cache store); PRE-CACHED hero assets checked in for the demo so the image surface always shows something without live provider calls.
4. Async-only execution model: the public API enqueues a job and returns a cache lookup — it is never awaited synchronously on any request path.
5. Safe failure: when no API keys are set or a provider errors, the functions return a placeholder/stub image path without throwing, so no caller is ever blocked.

**Definition of done.** `generateVenue2D` and `generateVenue3D` return cached images for a sample spec; the async + cache path is exercised by tests; the no-keys stub returns a placeholder without error; `pnpm verify` green; PR open.

**Rubric tie-in.** Solution & Innovation 20% (creativity / visual wow) + Tech & Architecture 15%.

**Key references.** The screenshot (2D/3D venue images, Gemini label); 10x plan §0.5 D4 (image-gen is reserve/ceiling, never synchronous on the critical path); `brand/` for visual direction and Apogee brand tokens.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Venue Image Studio lane (W14) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W14-venue-image-studio.md,
and the current packages/contracts/src/index.ts. Then read 10x plan §0.5 D4 ("image-gen is
reserve/ceiling, never synchronous on the critical path") in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md. Also skim brand/ for the
Apogee visual direction.

Your job: create NEW packages/media exporting generateVenue2D(spec) and generateVenue3D(spec)
behind a single ImageProvider interface, with adapters for Higgsfield and Gemini/Google image gen
(both env-gated). Build deterministic prompt builders from a {venue, headcount, tier, theme} spec
(2D = schematic seating/floor plan; 3D = rendered room). Add result caching keyed by a stable spec
hash, check in pre-cached hero assets for the demo, and implement the async-only execution model
(enqueue + cache lookup — never synchronous on the request path). When keys are absent or a
provider errors, return a stub/placeholder image without throwing.

You own ONLY packages/media/**. This is a NEW package — do NOT scaffold the app (it already exists),
do NOT run shadcn init or create-next-app. Import @venue/contracts and your own package only; do
not edit packages/contracts — if you need a type, append a proposal to .context/contract-changes.md
and use a local type until it lands. Do not touch packages/core (the ONLY place money is computed,
always integer bani), packages/ai, api/chat/route.ts, or any apps/web page. Image generation is
NEVER synchronous on the critical path — always async + cache + pre-cached demo assets.

Workflow: (1) restate your scope; (2) write docs/superpowers/specs/w14-plan.md; (3) run /autoplan
docs/superpowers/specs/w14-plan.md and apply approved decisions; (4) implement with tests — verify
the cached path, the no-keys stub, and the async model; (5) pnpm verify green; (6) /ship a PR to
main, noting the pre-cached hero assets and the interface W15 must call.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs; confirm the brand tokens and provider key env var names.
2. **Plan** — `docs/superpowers/specs/w14-plan.md` (interface design, adapter contracts, prompt templates, cache schema, stub strategy, pre-cached asset list).
3. **Review** — `/autoplan docs/superpowers/specs/w14-plan.md`; apply approved decisions.
4. **Build** — `ImageProvider` interface + adapters + prompt builders + cache + stubs + pre-cached hero assets; tests cover cached path and no-keys stub.
5. **Verify** — `pnpm --filter @venue/media test`; `pnpm verify`; confirm the async model never blocks.
6. **Ship** — `/ship`; PR to `main`, call out the W15-facing interface and the pre-cached demo assets.
