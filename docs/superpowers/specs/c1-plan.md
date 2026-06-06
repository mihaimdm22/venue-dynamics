# C1 — Landing (Two-Sided Story) · Plan

**Date:** 2026-06-06 · **Lane:** C1 (Computer B, cross wave) · **Owns:** `apps/web/src/app/(marketing)/**`

## Reality check (diverges from the workspace brief)

The C1 brief describes the landing as a server-composed stack of section components
(`page.tsx → Hero/About/Story/Market/Everything/Team`) reading copy from `content.ts`. That was
commit `e127cc9` (I5). A later commit — `85f746e feat(marketing): react-port the apogee neon
landing, replacing static html` — **replaced the live page**. Today `page.tsx` renders
`<ApogeeLanding />` (`components/apogee-landing.tsx`): a self-contained client component with its
**own inline `I18N` dict** (RO-default + EN toggle), a one-sided _demand_ story, and **every CTA
pointing only to `/concierge`**. The old section stack + `content.ts` (with the real Star Global
stats) is now **orphaned** — imported only by `__tests__/landing.test.tsx`, rendered nowhere. There
is no `e2e/` dir.

**User decisions (asked & answered):**

1. Update the **live neon page** (`apogee-landing.tsx`) — that is what visitors see, so pitch and
   demo agree.
2. **Keep the RO/EN toggle**, add the new supply copy to **both** dicts (parity). Cutting the
   toggle / making it EN-only is C2's job.

Out of scope still holds: engine, agents, DB, catalog, admin/concierge route bodies, contracts,
other lanes. We _describe_ the loop; we don't build it. No invented numbers — reuse the real Star
Global stats (`15 / 55,000+ / 350,000 / 1,500+`).

## Changes (all in `apogee-landing.tsx` + `apogee-landing.css` + its tests)

1. **Hero frames the two-sided choice.** Keep the primary `Start a plan → /concierge` (test-locked).
   Repurpose the ghost CTA to `Author a catalog → /admin`. Add a tertiary `View a sample class plan
→ /order/SGA-7F3K` link.
2. **New `#author` supply section** (mirrors the existing `#how` `.steps` layout): _upload the offer
   PDF → multimodal extraction into packages/items/artists the engine prices → admin refines prices
   in chat → publish & deploy._ Names the real mechanic; CTA `Open Star Global admin → /admin`.
3. **New `#proof` strip** surfacing the real Star Global stats (`15 / 55,000+ / 350,000 / 1,500+`,
   RO-formatted in RO) — the feasibility/impact proof, reused (not invented).
4. **Nav + footer** get a `Catalog` (`#author`) link; footer also links `/admin` + `/order/SGA-7F3K`
   so both app surfaces resolve from the page.
5. **i18n parity:** every new key added to both `ro` and `en` in the inline `I18N` dict.

## Tests (TDD, added to `apogee-landing.test.tsx`)

- Supply half renders: heading `From one PDF to a live catalog`, `Multimodal extraction`,
  body names `packages, items and artists`, `in plain chat`, `Publish & deploy`.
- Primary CTAs hit both sides: `Author a catalog`/`Open Star Global admin` → `/admin`;
  `Start a plan` → `/concierge`; sample → `/order/SGA-7F3K`.
- Real proof stats present (`15 / 55,000+ / 350,000 / 1,500+`).
- RO parity: RO heading `catalog viu` + `55.000+` render on the default (RO) surface.

Existing `apogee-landing.test.tsx`, `page.test.tsx`, and the orphaned `__tests__/landing.test.tsx`
stay green (we don't touch `content.ts` or the section components).

## Verify

`pnpm test:affected` during the loop, `pnpm verify` once before shipping. (No `e2e/landing.spec.ts`
exists; the brief's reference is stale.)
