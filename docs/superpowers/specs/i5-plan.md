# I5 — Landing: About · Story · Market · Everything · Team — Plan

> Lane I5. Self-contained public landing in the `(marketing)` route group telling the
> Apogee story across Hero + five named sections + footer. Build on `main` only.
> No `packages/ui` import; no root `layout.tsx`/`globals.css` edit. Brand tokens from `brand/`.

## 1. Owned scope (exclusive)

- `apps/web/src/app/(marketing)/page.tsx` — composes the landing (replaces the placeholder).
- `apps/web/src/app/(marketing)/layout.tsx` — **additive** route-group layout: loads local
  `next/font` + imports the scoped `marketing.css`, wraps children in `.apg-marketing`.
  Does NOT render `<html>`/`<body>` (root layout owns those).
- `apps/web/src/app/(marketing)/components/**` — all section components + marketing primitives.
- `apps/web/src/app/(marketing)/marketing.css` — brand tokens + helper classes, scoped under
  `.apg-marketing`.
- `apps/web/src/app/(marketing)/opengraph-image.png` + `twitter-image.png` — OG via Next file
  convention (self-contained, no `public/` dependency).
- Test infra (foundational, noted in PR): root `vitest.workspace.ts`, `apps/web/vitest.config.ts`,
  `apps/web/vitest.setup.ts`; testing deps added to `apps/web/package.json`.

**Do NOT touch:** `packages/ui` (no import), root `layout.tsx`/`globals.css`, `packages/contracts`,
`middleware.ts`, `env.ts`, any route group outside `(marketing)`.

## 2. Brand-token approach (self-contained, zero root edits)

Tailwind v4 is CSS-first and the root `globals.css` (owned by I3) has no `@theme` brand colors.
So the landing carries its **own** scoped styling:

- `(marketing)/fonts.ts` — `next/font/google` Playfair Display + Inter + JetBrains Mono, mirroring
  `brand/typography/next-font.ts` (variables `--apg-font-display/-sans/-mono`).
- `(marketing)/marketing.css` — defines the brand tokens (mirrors `brand/color/apogee-colors.css`
  - `brand/foundations/apogee-foundations.css`) as CSS custom properties scoped to `.apg-marketing`
    (Ink `#0B1020`, Violet `#5B4BE6`, Gold `#FFC15E`, Coral `#FF6B6B`, gradients Cosmos/Glow/Aurora,
    radii, shadows, apogee easing). Plus a few component helper classes (`.apg-cosmos`, `.apg-glow`,
    `.apg-rise` animation) that honor `prefers-reduced-motion`.
- Components style with Tailwind utility classes + arbitrary values referencing the scoped vars
  (e.g. `bg-[var(--apg-ink)]`, `text-[var(--apg-gold)]`, `font-[family-name:var(--apg-font-display)]`).
  Result: no edit to root `globals.css`; when I3's shared design system lands, components drop in
  cleanly. The `.apg-marketing` wrapper namespaces all tokens so nothing leaks to other routes.

## 3. Component tree

```
(marketing)/layout.tsx            ← fonts + marketing.css + <div class="apg-marketing">
(marketing)/page.tsx              ← <SiteHeader/> <main> Hero About Story Market Everything Team </main> <SiteFooter/>
(marketing)/content.ts            ← ALL copy + data, keyed by locale (en/ro) — EN/RO-ready
(marketing)/components/
  apogee-mark.tsx                 ← inline SVG mark + wordmark (no raster asset, themeable)
  site-header.tsx                 ← <header> brand + nav + primary CTA + <MobileNav/>
  mobile-nav.tsx                  ← "use client" disclosure toggle (the only client component)
  cta-link.tsx                    ← styled next/link, variant primary|secondary|ghost
  section.tsx                     ← <section aria-labelledby> + Eyebrow + Heading helper
  stat.tsx                        ← mono tabular stat (value + label)
  hero.tsx                        ← "Every event has a peak" + 3 CTAs + cosmos bg
  about.tsx                       ← what Apogee is + "LLM proposes, engine disposes"
  story.tsx                       ← Star Global origin + stats + next/image brand visual
  market.tsx                      ← opportunity + multi-event horizon + proof stats
  everything.tsx                  ← two personas + engine + wow features + whitelabel
  team.tsx                        ← Venew Dynamics member cards (role + photo placeholder)
  site-footer.tsx                 ← secondary nav + Apogee / Venew Dynamics attribution
  assets/apogee-cover.png         ← brand visual for Story (static import → next/image)
```

All components are React Server Components except `mobile-nav.tsx` (`"use client"`, holds the
open/close state — gives a real testable toggle).

## 4. Copy outline (real Star Global numbers, no invented figures)

- **Hero** — eyebrow "Apogee — by Venew Dynamics"; H1 "Every event has a peak"; sub "Apogee plans
  any event in a single conversation — the right package, honest math, a clear itemized plan.";
  CTAs: **Start planning** → `/concierge`, **Star Global admin** → `/admin`, **View sample class
  plan** → `/order/SGA-7F3K`.
- **About** — Apogee is a conversational booking + operations platform for high-emotion,
  multi-stakeholder, deadline-driven events. Principle in plain language: **"The LLM proposes; the
  deterministic engine disposes."** Real Star Global catalog → real prices (integer bani, computed
  only in `packages/core`).
- **Story** — Star Global Academic, "Keep Calm & Graduate Like a Star", Constanța / Mamaia;
  **15 years**, **55,000+ graduates**, **350,000 clients**, **1,500+ events**; producers, not
  intermediaries; Apogee grew from that operational reality.
- **Market** — academic celebrations at scale; the four Star Global numbers as proof of demand;
  multi-event expansion horizon (weddings, proms, corporate galas); a real, sizeable market.
- **Everything** — two personas (Class Rep books the whole promotion · Graduate personalizes their
  experience); the deterministic pricing engine; wow features (live budget pivot, artist economics,
  shareable class plan + QR, threshold coach); whitelabel / multi-event vision.
- **The Team** — Venew Dynamics; four member cards (Frontend, Backend/Engine, AI/Prompt, Design)
  with role + photo placeholder slot (data-driven, easy to fill).
- **Footer** — secondary links (Concierge, Admin, About, Story) + "Apogee — by Venew Dynamics".

## 5. EN/RO-ready string structure

`content.ts` exports `type Locale = "en" | "ro"` and `marketingContent: Record<Locale, Marketing>`
where `Marketing` holds every user-facing string + the structured data (nav, stats, features,
personas, team, footer). Components accept an optional `locale` prop defaulting to `"en"` and read
`marketingContent[locale]`. No string is hard-coded in JSX. Swapping in `next-intl` later is a
data-source change, not a JSX restructure. RO copy is provided alongside EN (warm, formal, correct
`ș`/`ț`).

## 6. Accessibility / performance

- Semantic landmarks: `<header>`, `<main>`, `<section aria-labelledby="…">`, `<footer>`, `<nav>`.
- Meaningful `alt` on the one `next/image` (Story brand visual); decorative avatars are
  `aria-hidden`. Color contrast ≥ WCAG AA (Ink/Paper text, white-on-violet buttons checked).
- RSC throughout; only `mobile-nav.tsx` ships JS. `next/image` for the optimized Story visual.
- Motion via apogee easing, gated by `prefers-reduced-motion`.
- Metadata: `metadata` export (title "Apogee — Every event has a peak", description, `openGraph`,
  `twitter`) + `opengraph-image.png`/`twitter-image.png` file convention.

## 7. Test plan (Testing Library + vitest/jsdom, ≥90% real coverage)

Infra: `apps/web/vitest.config.ts` (jsdom env, `@vitejs/plugin-react`), `vitest.setup.ts`
(`@testing-library/jest-dom` + mock `next/image`→`<img>`), root `vitest.workspace.ts` so
`pnpm test` runs both the node engine tests and the jsdom web tests.

Per-section render tests (behavior + content + hrefs — no snapshots, no "is defined"):

- **Hero** — renders H1 "Every event has a peak"; the three CTAs link to `/concierge`, `/admin`,
  `/order/SGA-7F3K`.
- **About** — renders its heading + "deterministic engine disposes" phrase.
- **Story** — renders its heading + all four stats (`15`, `55,000+`, `350,000`, `1,500+`) +
  "Constanța" / producers-not-intermediaries.
- **Market** — renders its heading + opportunity framing + at least one expansion vertical
  (weddings/proms/corporate).
- **Everything** — renders its heading + each feature callout (both personas, engine, budget pivot,
  artist economics, class plan + QR, threshold coach, whitelabel).
- **The Team** — renders its heading + every member card (role + name placeholder present).
- **Header/MobileNav** — toggle opens/closes the menu (user-event click changes `aria-expanded`).
- **Footer** — secondary links resolve to the correct hrefs + attribution text.
- **Page** — composes all sections (each landmark heading present) + metadata title asserted.
- **content.ts** — RO locale present for each section key (parity with EN) — keeps coverage real
  on the data module.

Coverage gate ≥90% statements/lines on `app/(marketing)/**`.

## 8. Definition of done

Hero + five named sections + footer render; every CTA links correctly; brand-accurate;
responsive; accessible; RSC + `next/image`; OG/metadata present; EN/RO-ready copy; ≥90% real
coverage; `pnpm verify` green; PR open. Self-contained — compiles and tests pass with no other lane.
