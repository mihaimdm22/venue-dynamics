# I5 — Landing: About · Story · Market · Everything · Team

> **Initial 8 (independent — run now).** · **Depends on:** `main` only · **Independent of:** the other 7.
> The brand-accurate, self-contained public landing telling the Apogee story across five named
> sections with working CTAs into every app surface — styled from `brand/` without touching `packages/ui` (I3).

## README

**Context.** `apps/web/src/app/(marketing)/page.tsx` today is a bare placeholder — a centered
headline and two links. This lane replaces it with a real public landing that tells the full Apogee
story: Hero, About, Story, Market, Everything, The Team, and a footer. Apogee ("Every event has a
peak") by Venew Dynamics launches on **Star Global Academic's real catalog** — Constanța / Mamaia,
15 years of operation, 55,000+ graduates, 350,000 clients, 1,500+ events; producers, not
intermediaries. The landing must be **self-contained**: it draws its colors, fonts, and tokens
directly from `brand/` (Ink `#0B1020`, Violet `#5B4BE6`, Gold `#FFC15E`, Coral `#FF6B6B`; Playfair
Display / Inter) via local marketing-scoped CSS and components. It does **not** import
`packages/ui` (owned by I3) — when I3 lands and the shared navbar ships, its components drop in at
merge with zero conflict. EN/RO-ready copy structure is required; locale toggle wiring is later.

**Goal.** A brand-accurate, self-contained landing in the `(marketing)` route group with Hero + the
five named sections (About, Story, Market, Everything, The Team) + a footer, working CTAs into
every app surface, fast RSC, accessible, OG/metadata, and ≥90% real Testing Library coverage.

**Scope (you own these, exclusively):**

- `apps/web/src/app/(marketing)/**` — `page.tsx`, an optional `(marketing)/layout.tsx` (local,
  additive — does NOT replace the root `layout.tsx`), section components, and a local
  `(marketing)/components/` folder for all marketing UI primitives.

**Out of scope / do NOT touch:**

- `packages/ui` (I3 owns the shared design system — do not import it or add to it).
- `apps/web/src/app/layout.tsx` and `apps/web/src/app/globals.css` (I3 owns the root shell — your
  `(marketing)` layout and any local styles are additive, scoped to this route group only).
- `packages/contracts` (frozen — do not edit; keep any new types local).
- `apps/web/src/middleware.ts` (I6) and `apps/web/src/env.ts` (I6).
- Any route group outside `(marketing)` — link to them; never edit them.

**Deliverables.**

1. **Hero** — "Every event has a peak" / Apogee by Venew Dynamics; tagline; primary CTAs: Start
   Planning → `/concierge`, Admin → `/admin`, View Sample Class Plan → `/order/[sample-id]`; brand
   colors + Playfair Display headline; responsive layout.
2. **About** — what Apogee is: a conversational booking + operations platform for high-emotion,
   multi-stakeholder, deadline-driven events. The inviolable principle in plain language: "LLM
   proposes, the deterministic engine disposes." Real Star Global catalog powering real prices.
3. **Story** — the origin narrative: Star Global Academic ("Keep Calm & Graduate Like a Star"),
   Constanța / Mamaia, 15 years / 55,000+ graduates / 350,000 clients / 1,500+ events,
   producers-not-intermediaries; how Apogee grew from that operational reality.
4. **Market** — the opportunity: academic celebrations at scale, the concrete Star Global numbers as
   proof of demand, and the multi-event expansion horizon (weddings, proms, corporate galas); framed
   as a real, sizeable market.
5. **Everything** — full capability overview: the concierge (two personas: Class Rep books the whole
   promotion; Graduate personalizes their experience), the deterministic pricing engine, the wow
   features (live budget pivot, artist economics, shareable class plan + QR, threshold coach), the
   whitelabel / multi-event vision.
6. **The Team** — Venew Dynamics team section; member cards with role + photo placeholder slots
   (easy to fill in); clean grid layout.
7. **Footer** — secondary navigation links (Concierge, Admin, About, Story) and the Apogee /
   Venew Dynamics attribution.
8. **Responsive + accessible + fast** — semantic landmarks (`<header>`, `<section aria-labelledby>`,
   `<footer>`), meaningful alt text on all images, color contrast ≥ WCAG AA, RSC with no
   unnecessary client components, optimized images (`next/image`), OG metadata + `<title>` per the
   Apogee brand.
9. **EN/RO-ready copy structure** — all user-facing strings extracted to a local constants file or
   collocated data object so the next pass can swap in next-intl without restructuring JSX.

**Definition of done.** The landing renders Hero + all five named sections (About, Story, Market,
Everything, The Team) + footer; every CTA links to the correct route; brand-accurate (colors, fonts,
tokens from `brand/`); responsive; accessible (semantic HTML, alt text, contrast); fast (RSC +
`next/image`); OG/metadata present; EN/RO-ready copy structure; ≥90% **real** Testing Library
coverage on the marketing module (behavior + content + links, no snapshot filler); `pnpm verify`
green; PR open. Self-contained: compiles and tests pass without any other lane.

**Rubric tie-in.** Pitch 10% + Problem & Impact 20%.

**Key references.**

- Master plan Part A (the Apogee story + business case; Star Global stats; the two personas; the wow features).
- `brand/brand-guidelines.md` + `brand/marketing/` + `brand/color/` + `brand/typography/` (tokens,
  fonts, logo — source of design truth).
- 10x plan §0.5 A (Star Global: 15 years / 55,000+ grads / 350,000 clients / 1,500+ events) +
  §"Product Vision & 10X Reframe" in
  `docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md`.
- Current `apps/web/src/app/(marketing)/page.tsx` (replace; preserve the two CTA routes).

---

## Initial prompt (paste into the Conductor workspace)

```
You are the Landing lane (I5) for the Apogee monorepo — one of 8 INDEPENDENT initial workspaces.
Read, in order: CLAUDE.md, ARCHITECTURE.md, docs/workspaces/00-MASTER-PLAN.md (especially the
"REVISION" + locked-stack section), docs/workspaces/initial-8/I5-landing-about-story-market-team.md,
TODOS.md, the current apps/web/src/app/(marketing)/page.tsx, brand/brand-guidelines.md,
brand/marketing/, brand/color/, brand/typography/, and 10x-plan §0.5 A + §"Product Vision & 10X
Reframe" in docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.

Your job: replace the bare landing placeholder with a brand-accurate, self-contained public landing
in the (marketing) route group. Deliver:

(1) Hero — "Every event has a peak" / Apogee by Venew Dynamics + primary CTAs to /concierge,
/admin, and /order/[sample-id].

(2) About — Apogee as a conversational booking + operations platform for high-emotion events; "LLM
proposes, the deterministic engine disposes"; real Star Global catalog.

(3) Story — Star Global Academic origin ("Keep Calm & Graduate Like a Star"); Constanța / Mamaia;
15 years / 55,000+ graduates / 350,000 clients / 1,500+ events; producers-not-intermediaries; how
Apogee grew from this.

(4) Market — the scale of academic celebrations + the multi-event expansion (weddings/proms/
corporate), framed with the concrete Star Global numbers as proof of demand.

(5) Everything — the full capability overview: two personas (Class Rep + Graduate), the
deterministic pricing engine, live budget pivot, artist economics, shareable class plan + QR,
threshold coach, whitelabel/multi-event vision.

(6) The Team — Venew Dynamics team section with member cards (role + photo placeholder, easy to
edit).

(7) Footer with secondary links.

(8) Responsive + accessible (semantic landmarks, alt text, WCAG AA contrast) + fast (RSC +
next/image) + OG metadata + EN/RO-ready copy structure (strings in a local constants object).

Owned files ONLY: apps/web/src/app/(marketing)/page.tsx, apps/web/src/app/(marketing)/layout.tsx
(only if needed and additive — NOT replacing the root layout), and all files under
apps/web/src/app/(marketing)/components/. All section components and marketing UI primitives live
in this local folder.

INDEPENDENCE + anti-merge-hell rules:
- Build on main only. Do NOT import packages/ui (I3 owns the shared design system; it is drop-in at
  merge — do not reach for it now). Style with brand tokens (Ink #0B1020, Violet #5B4BE6,
  Gold #FFC15E, Coral #FF6B6B; Playfair Display / Inter) applied via local CSS variables or Tailwind
  config extensions scoped to (marketing) — not by editing the root globals.css or layout.tsx
  (I3 owns those).
- Do NOT edit packages/contracts — keep any new types local to (marketing).
- Do NOT touch middleware.ts or env.ts (I6 owns them).
- The app already exists — do NOT scaffold (no create-next-app). Add deps to apps/web/package.json
  only if genuinely needed and note them.
- Money is integer bani; packages/core is the ONLY place prices compute. The landing is marketing
  copy — it does not compute prices.

Testing (REAL, >=90% coverage — no fake tests): use @testing-library/react + vitest (jsdom). Write
render tests for each named section: About renders its heading + at least one key content phrase;
Story renders its heading + the origin narrative stats (15 years, 55,000+, 350,000, 1,500+);
Market renders its heading + the opportunity framing; Everything renders its heading + each feature
callout; The Team renders its heading + at least one member card. Every CTA must link to the correct
route (/concierge, /admin, /order/[...]). If there is a responsive menu toggle, test it. Assert
behavior + content + hrefs — no snapshot-only tests, no "is defined" assertions.

Workflow:
(1) Orient — read the docs + current (marketing)/page.tsx + brand/ tokens; restate owned dirs and
the self-contained styling constraint in one paragraph.
(2) Plan — write docs/superpowers/specs/i5-plan.md (section breakdown, component tree, brand-token
approach, copy outline with real Star Global numbers, EN/RO-ready string structure, test plan).
(3) Review — run /autoplan docs/superpowers/specs/i5-plan.md and apply the approved decisions.
(4) TDD build — write Testing Library render tests for each section and each CTA first; implement
sections to green; keep pnpm verify green throughout.
(5) Verify — pnpm verify (typecheck + lint + tests) + coverage >=90% on the (marketing) module.
Check responsive layout and accessibility (semantic HTML, alt, contrast) visually or with /qa.
(6) Ship — /ship to open a PR to main. Note: no packages/ui import, no root layout/globals edit —
self-contained.
```

## Workflow

1. **Orient** — read the docs + current `(marketing)/page.tsx` + `brand/` tokens; restate owned dirs and the self-contained styling constraint.
2. **Plan** — `docs/superpowers/specs/i5-plan.md` (section breakdown, component tree, brand-token approach, copy outline with real Star Global numbers, EN/RO string structure, test plan).
3. **Review** — `/autoplan docs/superpowers/specs/i5-plan.md`; apply decisions.
4. **TDD** — Testing Library render tests for each named section + each CTA first; implement sections to green; `pnpm verify` green throughout.
5. **Verify** — `pnpm verify` + coverage ≥90% on the `(marketing)` module; check responsive layout + accessibility.
6. **Ship** — `/ship`; PR to `main`. No `packages/ui` import; no root layout/globals edit — self-contained.
