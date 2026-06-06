# W17 — Landing / Marketing Page

> **STATUS — audited 2026-06-06.** ✅ **DONE** (shipped in I5). This brief's scope is built and on `main`.
> **Evidence:** `apps/web/src/app/(marketing)/content.ts` (real Star Global stats: 15 yrs, 55,000+ graduates, 350,000 clients), `page.tsx` (Metadata + openGraph + twitter), `components/{hero,story,market,team,everything}.tsx` + `opengraph-image.png`.
> **Demo gap:** none. See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F.

> **Wave 4 (parallel).** · **Depends on:** W02 (shell + design system) · **Blocks:** nothing.
> The public face of Apogee: a brand-accurate story page that routes visitors to every product surface.

## README

**Context.** The app shell, navbar, and app-switcher are W02's territory. This lane owns the
marketing _content_ that lives inside that shell — the `(marketing)` route group in
`apps/web/src/app/(marketing)/`. The product is **Apogee by Venew Dynamics** — _"Every event
has a peak."_ The launch vertical is academic celebrations grounded in **Star Global Academic's
real 2025 catalog** (Constanța / Mamaia). The architecture is multi-event and whitelabel-ready
from day one. The landing page is the user's first encounter with that story; it must be
compelling enough to hit Pitch 10% and Problem & Impact 20% on its own.

**Goal.** A real, brand-accurate landing page telling the Apogee story end-to-end — hero,
problem, solution, personas, wow features, social proof, and multi-event vision — with working
CTAs into every product surface, rendered in EN and RO, fast.

**Scope (you own these, exclusively):**

- `apps/web/src/app/(marketing)/**` — `page.tsx`, section components, and any marketing
  sub-routes (e.g. `(marketing)/about`, `(marketing)/how-it-works` if you add them).

**Out of scope / do NOT touch:** the navbar, app-switcher, and shell (`apps/web/src/app/layout.tsx`,
`components/nav/**`, `components/shell/**`) — W02 owns them, you CONSUME them and link to surfaces.
Design tokens and primitives (`packages/ui/**`, `packages/config/**`) — W02. i18n source strings
(`apps/web/messages/**`, `apps/web/src/i18n/**`) — W08, use message keys, never hardcode copy.
`packages/contracts` — W01; propose changes via `.context/contract-changes.md`. Any other lane's
route group, component folder, or package.

**Deliverables.**

1. A landing page (`(marketing)/page.tsx`) covering the full Apogee story: a hero section
   ("Every event has a peak"), the problem statement (high-stakes, multi-stakeholder,
   budget-sensitive event booking), the solution (_LLM proposes, the engine disposes_ — a
   conversational concierge on Star Global's real catalog), the two personas (class rep booking
   the whole promotion; individual graduate personalizing toca/album/photo-shoot), and the wow
   features (live budget pivot, threshold coach, artist economics, shareable class plan + QR,
   multi-event / whitelabel vision — Apogee beyond graduation).
2. A "how it works" section illustrating the three-step flow: chat → live order card updates →
   confirm and share.
3. Social proof section from Star Global: 15 years in business, 55,000+ graduates served,
   1,500+ events. Attribute clearly; do not invent numbers.
4. Clear CTAs into every product surface: Concierge (`/concierge`), Admin (`/admin`), and a
   sample Class Plan (`/order/[id]`) — reinforcing the W02 app-switcher. Each CTA must be a
   real link using the Next.js `Link` component; no dead hrefs.
5. EN / RO via W08 message keys; fully responsive (mobile-first Tailwind); brand-accurate using
   tokens from `packages/config` and assets from `brand/` (logo, fonts, color palette — Ink
   `#0B1020`, Violet `#5B4BE6`, Gold `#FFC15E`, Coral `#FF6B6B`); fast (RSC + Next.js
   `Image` with explicit `width`/`height`/`priority`).

**Definition of done.** The landing renders the complete Apogee story with working CTAs to
every surface, in EN and RO. Brand tokens are consumed (not hardcoded). Images use `next/image`.
Lighthouse performance ≥ 85 (screenshot evidence). `pnpm verify` green. Only owned files
changed; any needed i18n key additions proposed in `.context/contract-changes.md`. PR open.

**Rubric tie-in.** Pitch 10% (the landing IS the pitch artifact) + Problem & Impact 20% (the
problem/solution/persona sections carry this criterion directly).

**Key references.** Master plan Part A (Apogee story, business case, personas, wow features);
`brand/brand-guidelines.md` and `brand/marketing/`; 10x plan §0.5 A (Star Global stats) +
§"Product Vision & 10X Reframe"; current `apps/web/src/app/(marketing)/page.tsx` (extend, do
not rewrite from scratch — read it first).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Landing / Marketing Page lane (W17) for Apogee. Read, in order: CLAUDE.md,
ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W17-landing-marketing-page.md,
the current apps/web/src/app/(marketing)/page.tsx, and master-plan Part A + 10x plan §0.5 A +
§"Product Vision & 10X Reframe" in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.
Also read brand/brand-guidelines.md and browse brand/marketing/ for available assets.

Your job: build a real, brand-accurate Apogee landing page in apps/web/src/app/(marketing)/
covering the full product story — hero ("Every event has a peak"), problem (high-stakes
multi-stakeholder event booking), solution (LLM proposes, the engine disposes, on Star Global's
real catalog), two personas (class rep + individual graduate), wow features (budget pivot,
threshold coach, artist economics, shareable class plan + QR, multi-event vision), Star Global
social proof (15 years / 55,000+ graduates / 1,500+ events — cite only verified numbers from
the plan), and working CTAs into /concierge, /admin, /order/[id]. EN/RO via next-intl message
keys (W08 owns messages/**; use existing keys or propose additions in .context/contract-changes.md
— never hardcode copy). Use next/image + RSC for performance. Consume brand tokens from
packages/config and assets from brand/ — do not invent colors or fonts.

You own ONLY apps/web/src/app/(marketing)/**. Do NOT touch: layout.tsx, the navbar or shell
(components/nav/**, components/shell/**) — W02 owns them, you CONSUME them. Do NOT touch
packages/ui/**, packages/config/**, apps/web/messages/**, packages/contracts. The app already
exists — do NOT scaffold or re-run pnpm install casually; add deps to apps/web/package.json if
needed and note them. Money is integer bani and packages/core is the ONLY place prices compute
(the landing page never does arithmetic on money).

Anti-merge-hell rules: packages/contracts is FROZEN — propose changes via
.context/contract-changes.md only. Do not edit other lanes' files. Do not hardcode i18n copy.

Workflow: (1) restate your scope in one paragraph; (2) write an implementation plan to
docs/superpowers/specs/w17-plan.md; (3) run /autoplan docs/superpowers/specs/w17-plan.md and
apply approved decisions; (4) build the landing page section by section — keep pnpm verify
green throughout; (5) run /qa on the marketing route in both locales, capture Lighthouse
evidence, verify all CTAs resolve; (6) run /ship to open a PR to main with a screenshot of
the landing, the Lighthouse score, and any .context/contract-changes.md proposals called out
for the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs; note which brand assets and i18n
   keys already exist.
2. **Plan** — `docs/superpowers/specs/w17-plan.md` (section list, component breakdown, asset
   plan, i18n key list, CTA mapping).
3. **Review** — `/autoplan docs/superpowers/specs/w17-plan.md`; apply approved decisions.
4. **Build** — implement section by section in RSC; consume brand tokens; use message keys;
   wire CTAs; keep `pnpm verify` green throughout.
5. **Verify** — `/qa` the marketing route in EN and RO; capture Lighthouse screenshot; confirm
   all CTAs resolve to real routes; `pnpm verify`.
6. **Ship** — `/ship`; PR to `main` with landing screenshot, Lighthouse score, and any
   `.context/contract-changes.md` proposals noted for the integrator.
