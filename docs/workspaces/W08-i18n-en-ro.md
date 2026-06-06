# W08 — i18n EN/RO

> **STATUS — audited 2026-06-06.** ⛔ **CUT from the demo MVP** (backlog; brief retained). next-intl is wired (`apps/web/src/i18n/request.ts` + `locale` cookie) but only ~14 chrome strings are translated (`apps/web/messages/{en,ro}.json`); the landing ignores next-intl and renders `defaultLocale`/`"en"` (`(marketing)/page.tsx`). Demo removes the toggle (M9); full message coverage deferred.
> **Already built:** `LocaleToggle` (cookie-based, app chrome only via `app-nav.tsx`), next-intl request config, EN/RO chrome JSON, and full RO landing copy already in `apps/web/src/app/(marketing)/content.ts` (`ro:` block) — unused by components.
> See [`00-MASTER-PLAN.md`](./00-MASTER-PLAN.md) Part F. Revisit post-demo.

> **Wave 1 (parallel).** · **Depends on:** W01 (contracts) · **Blocks:** nothing (other UI lanes consume keys).
> Full EN/RO message coverage at the render edge — display strings only, never prices.

## README

**Context.** next-intl EN/RO is already wired (`apps/web/messages/{en,ro}.json`, `apps/web/src/i18n/request.ts`). The coverage is skeletal. This lane fills it out completely and enforces the invariant: **numbers never live in messages**. Romanian strings run ~30% longer than English; correct comma-below ș/ț (U+0219/U+021B, not cedilla), formal register `dumneavoastră`. Locale-correct formatting (`Intl.NumberFormat`) lives at the render edge only; the cart and engine are locale-agnostic so a mid-chat EN↔RO switch leaves all totals byte-identical.

**Goal.** Full EN/RO message coverage + locale-correct number/currency formatting helpers at the render edge, with zero numeric price strings living in messages.

**Scope (you own these, exclusively):**

- `apps/web/messages/**` — `en.json`, `ro.json`.
- `apps/web/src/i18n/**` — `request.ts`, config.

**Out of scope / do NOT touch:** any price or catalog number (W03/W04 — the engine owns numbers), component styling/logic (consume keys, don't restyle — that is W02/W06/W07/W10/W17), `apps/web/src/middleware.ts` locale routing (W19 — if a matcher change is needed, propose it via `.context/contract-changes.md`), `packages/contracts` (FROZEN).

**Deliverables.**

1. Full EN + RO message maps for: catalog display labels (every SKU/package/venue/artist name), summary headings, conversation chrome, admin labels, landing copy keys, error/empty/loading states, quick-reply chips.
2. `Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' | 'EUR' })` helper(s) with cached formatter instances, used at the render edge only.
3. Per-message language detection wiring (the cart stays language-agnostic so a mid-chat EN↔RO switch leaves totals identical).
4. A documented width-reserve note for RO (~30% longer) added as a comment in the message files or a companion `i18n/notes.md`.
5. A check/test asserting no numeric price strings live in messages (scan both JSON files for bare number patterns; fail if found).

**Definition of done.** next-intl resolves both locales; the toggle persists; no price strings in messages; ș/ț are correct codepoints (U+0219/U+021B); `pnpm verify` green; PR open.

**Rubric tie-in.** Solution 20% (multilingual, seamless code-switching) + Pitch 10%.

**Key references.** 10x plan §"Multilingual EN/RO with seamless code-switching"; `DESIGN.md` (EN/RO notes); current `apps/web/messages/en.json`, `apps/web/messages/ro.json`, `apps/web/src/i18n/request.ts`.

---

## Initial prompt (paste into the Conductor workspace)

```
You are the i18n EN/RO lane (W08) for Apogee. Read, in order: CLAUDE.md, ARCHITECTURE.md,
docs/workspaces/00-MASTER-PLAN.md, docs/workspaces/W08-i18n-en-ro.md, the current
apps/web/messages/en.json, apps/web/messages/ro.json, apps/web/src/i18n/request.ts, and the 10x-plan
section "Multilingual EN/RO with seamless code-switching" in
docs/superpowers/specs/2026-06-05-graduation-concierge-10x-plan.md.
Also read DESIGN.md for EN/RO notes.

Your job: fill out complete EN + RO message maps covering catalog display labels (every SKU/package/
venue/artist name), summary headings, conversation chrome, admin labels, landing copy keys,
error/empty/loading states, and quick-reply chips. Add Intl.NumberFormat helpers with cached formatter
instances (ro-RO, RON + EUR) for use at the render edge only. Wire per-message language detection so
the cart stays locale-agnostic and a mid-chat EN<->RO switch leaves totals identical. Document the
~30% width-reserve for RO. Write a check/test that scans both JSON files for bare numeric price
strings and fails if any are found.

Romanian correctness: use comma-below ș/ț (U+0219/U+021B, NOT cedilla U+015F/U+0163); formal
register dumneavoastră throughout.

You own ONLY: apps/web/messages/**, apps/web/src/i18n/**.
Do NOT touch: any price or catalog number — numbers must never live in messages (W03/W04 own them);
component styling or logic — consume keys, don't restyle (W02/W06/W07/W10/W17 own components);
apps/web/src/middleware.ts locale routing (W19 — if you need a matcher change, propose it in
.context/contract-changes.md); packages/contracts (FROZEN).
The app already exists — do NOT scaffold. Money is integer bani; the engine is the only place prices
compute. Do not edit other lanes' files.

Workflow: (1) restate your scope + owned dirs; (2) write your implementation plan to
docs/superpowers/specs/w08-plan.md; (3) run /autoplan docs/superpowers/specs/w08-plan.md and apply
approved decisions; (4) build — draft EN keys first, then RO translations, then formatters, then the
no-price-in-messages check; keep pnpm verify green; (5) verify both locales resolve, toggle persists,
no price strings in messages, ș/ț codepoints correct; (6) run /ship to open a PR to main with rubric
notes (Solution 20% + Pitch 10%) and any contract-changes.md proposals called out for the integrator.
```

## Workflow

1. **Orient** — read the docs; restate scope + owned dirs in one paragraph.
2. **Plan** — `docs/superpowers/specs/w08-plan.md` (key taxonomy, RO width-reserve approach, formatter design, the no-price check strategy).
3. **Review** — `/autoplan docs/superpowers/specs/w08-plan.md`; apply approved decisions.
4. **Build** — EN keys first; RO translations (correct ș/ț, formal register); `Intl.NumberFormat` helpers; no-price-in-messages check; keep `pnpm verify` green.
5. **Verify** — both locales resolve; toggle persists; no price strings in messages; ș/ț are U+0219/U+021B; `pnpm verify`.
6. **Ship** — `/ship`; PR to `main` with rubric tie-in and any `.context/contract-changes.md` proposals (e.g. middleware matcher) flagged for the integrator.
