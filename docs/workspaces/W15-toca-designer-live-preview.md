# W15 — Toca Designer + Live Preview

> **STATUS — audited 2026-06-06.** ✨ **STRETCH → S2** (Computer-B upside; cherry-picked only if green). Not built yet — no `components/toca` and no `(class)/toca` route (though `TOCA_PRINT`/`TOCA_PAINTED` SKUs exist in `packages/catalog`, there is no designer UI/preview).
> **Already built:** catalog SKUs only (`packages/catalog/src/items.ts`); no designer/preview UI.
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part E STRETCH template. The core demo does not depend on this.

> **Wave 3 (parallel).** · **Depends on:** W01 (contracts), W14 (media adapter) · **Blocks:** nothing.
> The individual persona's 30-second visual delight: pick a toca template, see a live cached preview, add to plan at the catalog price.

## README

**Context.** 10x plan §0.5 D4 defines the toca (graduation cap) designer as the INDIVIDUAL persona's signature quick flow. 35 real templates exist; print (90 RON) or hand-painted (200 RON) — those prices come from the W04 catalog, never computed here. The live preview is driven by `packages/media` (W14); for the demo it shows a pre-cached hero asset so it never blocks. The selection must flow into the plan so the engine (W03) prices the `designToca` choice.

**Goal.** A toca designer UI with a live (cached) preview, powered by `packages/media`, that emits a `designToca` selection into the plan at the correct catalog price — framed as the individual 30-second flow but reachable from both personas.

**Scope (you own these, exclusively):**

- `apps/web/src/components/toca/**`
- `apps/web/src/app/(class)/toca/**`

**Out of scope / do NOT touch:** `packages/media` internals (W14 — you CALL `packages/media`, you do not own it), pricing computation (`packages/core` — W03; toca prices come from the catalog W04, never compute them yourself), the concierge chat UI (`components/chat/**` — W06) and the agent route (`packages/ai/**`, `api/chat/route.ts` — W05), `packages/contracts` (W01 — propose any type additions via `.context/contract-changes.md`).

**Deliverables.**

1. A toca designer UI: pick from a template list (or type a custom message), choose print vs hand-painted (price shown from the catalog, never recomputed), choose colors and graphic.
2. A live preview rendered via `packages/media` (W14's `generateVenue3D`-equivalent toca call), async + pre-cached hero asset so it never blocks the demo even without live image keys.
3. An add-to-plan handoff that emits a `designToca` selection so the engine prices it into the cart at the correct catalog price.
4. The flow is framed as the individual persona's quick 30-second entry point but reachable from both the class-rep and individual paths.
5. Accessible, mobile-responsive; a graceful preview fallback (stub image) when image keys are absent.

**Definition of done.** The designer renders and accepts input; the preview shows a cached/stub image without needing live keys; the `designToca` selection flows into the plan priced from the catalog; `pnpm verify` green; PR open.

**Rubric tie-in.** Solution & Innovation 20% (creativity / relatable individual flow) + Working demo on real data 25%.

**Key references.** 10x plan §0.5 D4 (toca designer + live preview, individual persona); W14's `packages/media` public interface (call it, don't re-implement); W04's toca catalog prices (print 90 RON / hand-painted 200 RON — display from catalog, never hardcode arithmetic).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Toca Designer + Live Preview lane (W15) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W15-toca-designer-live-preview.md,
the current packages/contracts/src/index.ts, packages/catalog/src/index.ts (toca entries), and
packages/media/src/index.ts (the W14 adapter you will call). Then read 10x plan §0.5 D4 (toca
designer + live preview, individual persona) in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: build the toca designer UI in apps/web/src/components/toca/** and
apps/web/src/app/(class)/toca/**. The designer lets a user pick a template (or type a custom
message), choose print vs hand-painted, and select colors/graphic. Show the price from the catalog
— never compute it yourself. Render a live preview by calling packages/media (W14) asynchronously;
use a pre-cached hero asset so the demo never blocks when image keys are absent. Emit a designToca
selection that flows into the plan so packages/core prices it correctly. Frame it as the
individual persona's 30-second flow, reachable from both personas.

You own ONLY apps/web/src/components/toca/** and apps/web/src/app/(class)/toca/**. The app already
exists — do NOT scaffold (no create-next-app, no shadcn init). Money is integer bani and
packages/core is the ONLY place prices are computed — display toca prices from the catalog, never
do arithmetic on them here. Image generation is NEVER synchronous on the critical path — call
packages/media async + use pre-cached demo assets. Do not edit packages/contracts; if you need a
type addition, append it to .context/contract-changes.md and use a local type until it lands. Do
not touch packages/media internals (W14), packages/core (W03), packages/ai or api/chat/route.ts
(W05), components/chat (W06), or any other lane's files.

Workflow: (1) restate your scope; (2) write docs/superpowers/specs/w15-plan.md; (3) run /autoplan
docs/superpowers/specs/w15-plan.md and apply approved decisions; (4) build the designer + preview
+ plan handoff against fixtures; verify mobile and a11y; (5) pnpm verify green; (6) /ship a PR to
main, noting how the designToca selection and the pre-cached demo flow work.
```

## Workflow

1. **Orient** — read the docs; restate scope; confirm the W14 media adapter interface and W04 toca catalog prices.
2. **Plan** — `docs/superpowers/specs/w15-plan.md` (component tree, template picker, preview async strategy, plan handoff, a11y/mobile notes).
3. **Review** — `/autoplan docs/superpowers/specs/w15-plan.md`; apply approved decisions.
4. **Build** — designer component + async preview (calls W14) + pre-cached hero asset + `designToca` plan handoff; mobile + a11y pass.
5. **Verify** — `pnpm verify`; confirm preview works stub-only (no live keys required); confirm price displayed matches catalog, no arithmetic.
6. **Ship** — `/ship`; PR to `main`, note the W14 dependency and the no-keys graceful path.
