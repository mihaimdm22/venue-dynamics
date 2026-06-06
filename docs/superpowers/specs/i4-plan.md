# I4 — Pricing & Rules Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the pure `packages/core` pricing/rules engine for the **individual graduate booking flow** — rules R1–R13, the canonical discount order (R10), `optimizeForBudget`, and `formatMoney` — correct to the bani, with an exhaustive REAL golden test suite that compiles and passes green on `main` alone (inline fixtures only).

**Architecture:** The engine stays a pure function module: cart in → `BookingSummary`/`MutationResult` out, no I/O. The frozen `@venue/contracts` types and the class-scale `@venue/catalog` stub are untouched. The individual-flow SKUs/bundles do not exist on `main`, so they live as **inline fixtures local to `packages/core`** (`catalog.fixtures.ts`); I1's richer catalog is drop-in at merge. The individual pipeline is gated on `cart.persona === "individual"` so the existing class-scale behaviour (and its 5 green tests) is preserved byte-for-byte. A small **dependency-injection seam** (`opts: { items?, bundles?, now? }`, all optional) keeps the existing `applyMutation(cart)` callers in `apps/web` and `packages/ai` compiling unchanged while letting tests inject fixtures + a fixed clock (deterministic R9).

**Tech Stack:** TypeScript (ESM, `tsc --noEmit`), Vitest 4 + `@vitest/coverage-v8`, integer-bani money math.

---

## 1. Context & constraints (read before touching code)

- **Money is integer bani.** `packages/core` is the ONLY place prices compute. `roundBani` is ROUND_HALF_UP via `Math.floor(n + 0.5)` — never `Math.round`/banker's.
- **`@venue/contracts` is FROZEN.** Do not edit it. Any new type stays **local to `packages/core`** and is logged in `.context/contract-changes.md`.
- **`@venue/catalog` is read-only and class-scale.** It has `PKG_BASE/EXPERT/VIP`, `OUTDOOR`, `BANQUET`, … — **none** of the individual-flow SKUs. We add those as inline fixtures; we do NOT depend on I1.
- **Do not break `pnpm verify`.** `applyMutation` is imported and called as `applyMutation(cart)` in `apps/web/src/app/api/chat/route.ts:52` and 5× in `packages/ai/src/tools.ts`. Its public shape MUST stay `applyMutation(cart, mutation?, opts?): MutationResult` with both new args optional, and the `cart`-only call must behave exactly as today for `persona === "class_rep"`.
- **The frozen `Cart` lacks `guestAge`, `confirmed`.** R4 (18+) and R13 (confirm gate) need them → local `BookingCart extends Cart` with both optional (so a plain `Cart` is still assignable). Logged for contract consolidation.
- **Determinism:** R9 reads "now". Tests inject `opts.now` (a fixed `Date`) so early-bird never flakes. Default `now = new Date()` only on the live path.
- **Strict TS (verify-breaking if ignored):** `tsconfig.base.json` sets `strict` + **`noUncheckedIndexedAccess`**. Every `arr[i]`, `record[key]`, and `.find()` result is `T | undefined` — guard it (`const item = findItem(sku); if (!item) continue;`, the pattern the existing engine already uses). No bare indexed deref, no `!` non-null on lookups. Unknown SKUs **degrade** (skip the line), never throw — mirror the existing "empty / unknown-sku cart totals zero" test on the individual path too.
- **Resolved rule decisions (from plan review):**
  - **R9 gates on date only** (`ceremonyDateISO` set and ≥30 days out), not on `cart.confirmed`. The 10x-plan prose says "confirmed 30+ days" but the machine-readable seed + canonical example don't gate the _computation_ on confirm, and the live preview must show the early-bird before the user confirms. Documented deviation.
  - **R4 after-party qty cap** uses **total** guest count = à-la-carte `EXTRA_GUEST` + `GUEST_FRONT_ROW` + bundle-included guests (consistent with DD6's R8 counting). `qty <= 1 + totalGuests`.
  - **EUR is shown two intentional ways:** `Money.eur` is whole-euro (`roundBani(bani/100/5)`, the frozen contract field); `formatMoney(_,"EUR")` is cent-precise display (`326,23 EUR`, per spec deliverable 1). A code comment marks this so nobody "aligns" them and breaks a golden test.

### Key design decisions (for /autoplan eng review)

- **DD1 — Persona gating.** R1–R13 run only for `persona === "individual"`. `class_rep` carts keep the current per-graduate multiplier path. R1's "exactly one auto CEREMONY*TICKET in every cart" means every \_individual* booking. This is the only way to add the full engine without breaking the 5 class-scale golden tests.
- **DD2 — Bundles are SKUs in `cart.items`.** A bundle id (`BUNDLE_CLASSIC`, …) is a `CartItem` whose `sku` resolves to a fixture `CatalogItem` priced at the **bundle price** (saving baked in). Bundle _composition_ (included guests, owns-photo, owns-video, `listValueBani`) is local metadata in `FIXTURE_BUNDLES` (the frozen `CatalogItem` has no such field). This keeps the frozen `Cart` shape (`items[]`) — no `bundleId` field needed.
- **DD3 — DI seam, fixtures default for individual.** `opts.items`/`opts.bundles` default to the inline fixtures for `individual`, and to `@venue/catalog` for `class_rep`. Tests pass fixtures explicitly for clarity; the live path works without opts. At merge, swap the individual default to I1's catalog = "drop-in".
- **DD4 — `applyMutation` gains an optional mutation algebra.** `applyMutation(cart)` (no mutation) = recompute + validate (+ structural normalise for individual). `applyMutation(cart, mutation, opts)` applies one `Mutation` with rule enforcement (R1 auto-add, R2/R3 cascade, R8 hard block, R11 tier swap, R13 confirm) and can **reject** a mutation (return the prior cart unchanged) — that is how "adding an 11th guest does not mutate the cart" is honoured.
- **DD5 — R6 disabled under any bundle.** Per R6 + D7 + the canonical example, when a bundle is present the combo discount does not apply at all (the bundle owns its photo/video). À-la-carte photo+video on top of a bundle is explicitly out of scope (documented), not silently discounted.
- **DD6 — R5/R8 guest counting (D7).** R5 threshold counts **à-la-carte `EXTRA_GUEST` only**. R8 cap (max 10) counts à-la-carte `EXTRA_GUEST` + `GUEST_FRONT_ROW` + **bundle-included guests**. `GUEST_FRONT_ROW` counts toward the cap but is never discounted and never counts toward R5 thresholds.
- **DD7 — `optimizeForBudget` swaps à-la-carte photo/video only.** Deterministic ladder (DD details in §5). Bundles are atomic (no bundle-tier downgrade in v1 — documented as future). Never drops ceremony/gown/guests/after-party unless `opts.allowCoreDrops`.

---

## 2. File structure

```
packages/core/src/
  money.ts                      (modify)  + formatMoney(bani, currency, locale); keep roundBani, money
  catalog.fixtures.ts           (create)  FIXTURE_ITEMS, FIXTURE_BUNDLES, individualCatalog() resolver
  types.ts                      (create)  BookingCart, EngineOptions, Mutation, Swap, BudgetResult, BundleSpec
  engine.ts                     (modify)  individual pipeline (R1–R13, R10 order) + optimizeForBudget; keep class-scale path
  index.ts                      (modify)  export optimizeForBudget, formatMoney, public types
  engine.test.ts                (keep)    existing 5 class-scale tests — DO NOT change assertions
  money.test.ts                 (create)  roundBani boundary, money(), formatMoney golden strings
  engine.individual.test.ts     (create)  R1–R13 golden + violation + boundary + canonical-worked-example
  optimize.test.ts              (create)  optimizeForBudget: over→under, already-under, impossible
.context/contract-changes.md    (create)  proposal: promote BookingCart fields + new types + fixtures to contracts/catalog
```

Each file has one responsibility: `catalog.fixtures.ts` = data; `types.ts` = local types; `engine.ts` = logic; one test file per concern.

---

## 3. Inline fixture catalog (EXACT bani — do not invent)

All prices are list price × 100. Source: 10x plan §"(a) Itemized Catalog" + §"(b) Bundles" (audited).

### `FIXTURE_ITEMS` (`CatalogItem[]`)

| sku               | name.en                      | priceBani | unit         | tierGroup | requires           |
| ----------------- | ---------------------------- | --------: | ------------ | --------- | ------------------ |
| `CEREMONY_TICKET` | Graduate Ceremony Seat       |     15000 | per_graduate | null      | —                  |
| `EXTRA_GUEST`     | Extra Guest Ticket           |      8000 | per_attendee | null      | CEREMONY_TICKET    |
| `GUEST_FRONT_ROW` | Premium Front-Row Guest Seat |     14000 | per_attendee | null      | CEREMONY_TICKET    |
| `GOWN_RENTAL`     | Graduation Gown Rental       |     12000 | per_graduate | null      | CEREMONY_TICKET    |
| `GOWN_HOOD`       | Academic Hood                |      4000 | per_graduate | null      | GOWN_RENTAL        |
| `PHOTO_BASIC`     | Photography — Essential      |     18000 | per_graduate | photo     | —                  |
| `PHOTO_STANDARD`  | Photography — Classic        |     32000 | per_graduate | photo     | —                  |
| `PHOTO_PREMIUM`   | Photography — Grand          |     56000 | per_graduate | photo     | —                  |
| `VIDEO_HIGHLIGHT` | Videography — Highlight Reel |     35000 | per_graduate | video     | —                  |
| `VIDEO_FULL`      | Videography — Full Ceremony  |     60000 | per_graduate | video     | —                  |
| `LIVESTREAM`      | Private Livestream           |     12000 | per_booking  | null      | —                  |
| `AFTER_PARTY`     | After-Party Ticket           |     16000 | per_attendee | null      | CEREMONY_TICKET    |
| `PHOTO_BOOK`      | Premium Printed Photo Book   |     22000 | per_booking  | null      | (one of PHOTO\_\*) |
| `DIPLOMA_FRAME`   | Framed Diploma Holder        |      9000 | per_graduate | null      | —                  |
| `FLOWERS`         | Celebration Flower Bouquet   |      7000 | per_booking  | null      | —                  |
| `TRANSPORT`       | Premium Transport            |     20000 | per_booking  | null      | —                  |

> `tierGroup` "photo"/"video" used for R11 exclusivity (both are valid `TierGroup` members in the frozen contract). `requires` drives R2/R3/R4; `requiresOneOf` drives R7 (`PHOTO_BOOK` needs _any one_ photo tier — the frozen `requires` is all-of).
>
> **Typing (C1 fix — do NOT `as const satisfies CatalogItem[]`):** define `interface FixtureItem extends CatalogItem { requiresOneOf?: string[] }` in `types.ts`, then `export const FIXTURE_ITEMS: FixtureItem[] = [ … ];` with **no `as const`**. Reasons: (a) the `requiresOneOf` field is excess on `CatalogItem`, so `satisfies CatalogItem[]` throws TS2353; (b) `as const` would make populated `requires: ["CEREMONY_TICKET"]` a `readonly` tuple, not assignable to `CatalogItem.requires: string[]`. A plainly-typed `FixtureItem[]` resolves both. We look items up by string, so we don't need literal SKU types.

### `FIXTURE_BUNDLES` (`Record<string, BundleSpec>`)

`BundleSpec = { id; name: {en,ro}; priceBani; listValueBani; includes: Array<{sku; qty}>; includedGuests; ownsPhoto; ownsVideo }`

| id                  | priceBani | listValueBani | saving | includes                                                                                                                | includedGuests | ownsPhoto | ownsVideo |
| ------------------- | --------: | ------------: | -----: | ----------------------------------------------------------------------------------------------------------------------- | -------------: | --------- | --------- |
| `BUNDLE_ESSENTIALS` |     39900 |         45000 |   5100 | CEREMONY_TICKET×1, GOWN_RENTAL×1, PHOTO_BASIC×1                                                                         |              0 | true      | false     |
| `BUNDLE_CLASSIC`    |     94900 |        110000 |  15100 | CEREMONY_TICKET×1, GOWN_RENTAL×1, PHOTO_STANDARD×1, VIDEO_HIGHLIGHT×1, EXTRA_GUEST×2                                    |              2 | true      | true      |
| `BUNDLE_PREMIUM`    |    174900 |        213000 |  38100 | CEREMONY_TICKET×1, GOWN_RENTAL×1, GOWN_HOOD×1, PHOTO_PREMIUM×1, VIDEO_FULL×1, EXTRA_GUEST×4, PHOTO_BOOK×1, LIVESTREAM×1 |              4 | true      | true      |

`listValueBani` MUST equal the straight sum of component list prices (a test reconstructs it):

- Essentials: 15000 + 12000 + 18000 = **45000** ✓
- Classic: 15000 + 12000 + 32000 + 35000 + 2×8000(16000) = **110000** ✓
- Grand: 15000 + 12000 + 4000 + 56000 + 60000 + 4×8000(32000) + 22000 + 12000 = **213000** ✓

---

## 4. computeSummary — discount order (R10, individual pipeline)

Deterministic; no discount applied twice. Pseudocode:

```
computeSummary(cart, opts):
  if cart.persona !== "individual": return <existing class-scale computeSummary>   // unchanged
  items, bundles = resolve(opts)                                                   // default = fixtures
  bundleLine = first cart.item whose sku is in bundles (R: one bundle)
  alacarte   = cart.items minus the bundle item, minus any CEREMONY_TICKET dupes (R1 keeps 1)

  // 1. resolve bundle price (replaces its parts; R5/R6 never touch bundle items)
  subtotal = 0; lines = []
  if bundleLine: push line { sku, label, qty:1, lineTotal: bundle.priceBani, appliedRules:["R10:bundle"] }
                 subtotal += bundle.priceBani
  // for the ceremony ticket: if no bundle, R1 ensures exactly one CEREMONY_TICKET line (added by applyMutation;
  // computeSummary prices whatever is present, ceremony qty clamped to 1)

  // 2a. à-la-carte lines at list price (per_attendee/per_graduate × classSize; classSize=1 for individual)
  for ci in alacarte: lineBani = item.priceBani * ci.qty   // multiplier 1 for individual
                      lines.push(...); subtotal += lineBani

  // 2b. R5 on the aggregated à-la-carte EXTRA_GUEST line (front-row & bundle guests excluded)
  g = total à-la-carte EXTRA_GUEST qty
  pct5 = g<=3 ? 0 : g<=6 ? 10 : 15
  if pct5: disc = roundBani(extraGuestLineBani * pct5/100); reduce that line by disc; subtotal -= disc

  // 2c. R6 video combo: only if NO bundle present AND à-la-carte photo present AND à-la-carte video present
  if !bundleLine && hasAlacartePhoto && hasAlacarteVideo:
      disc = roundBani(videoLineBani * 12/100); reduce video line by disc; subtotal -= disc

  // 3. subtotal is now post-R5/R6
  // 4. R9 early-bird on whole subtotal (incl. bundle) if ceremonyDateISO set and daysUntil(now) >= 30
  if cart.ceremonyDateISO && daysBetween(now, ceremony) >= 30:
      disc = roundBani(subtotal * 5/100); subtotal -= disc

  // 5. subtotal IS the VAT-inclusive total
  total = subtotal
  vat   = total - roundBani(total / (1 + VAT_RATE/100))     // VAT_RATE=21
  perGraduate = classSize>0 ? roundBani(total/classSize) : null
  bookingRef  = cart.confirmed ? "GC-" + deterministic id : undefined   // R13
  return { lines, subtotal: money(subtotalBeforeR9 OR ???), total: money(total), vat: money(vat), perGraduate }
```

> **`subtotal` field semantics:** `BookingSummary.subtotal` = sum of lines **after R5/R6 but before R9** (so the rendered card can show "subtotal → early-bird −5% → total"). `total` = after R9. For the canonical example: `subtotal` = 171700, `total` = 163115. (If no R9, subtotal === total.)

`daysBetween(now, ceremony)` = `Math.floor((ceremonyMs - nowMs) / 86_400_000)`. Tests build ceremony = `now + N*86400000` so the value is exactly N (30 qualifies, 29 does not).

---

## 5. optimizeForBudget(cart, ceilingBani, opts?)

Returns `BudgetResult = { cart, summary, swaps: Swap[], metBudget: boolean, explanation?: {en,ro}, violations: Violation[] }`.
`Swap = { from: string; to: string; savedBani: number; reason: string }` (`to: ""` means dropped).

Deterministic ladder, recompute + re-validate after each swap, stop as soon as `total <= ceiling`:

1. `VIDEO_FULL` → `VIDEO_HIGHLIGHT`
2. `PHOTO_PREMIUM` → `PHOTO_STANDARD`
3. `PHOTO_STANDARD` → `PHOTO_BASIC`
4. `VIDEO_HIGHLIGHT` → drop (remove video)

Protected (never touched unless `opts.allowCoreDrops`): `CEREMONY_TICKET`, `GOWN_RENTAL`, `GOWN_HOOD`, `EXTRA_GUEST`, `GUEST_FRONT_ROW`, `AFTER_PARTY`, `PHOTO_BASIC`, any bundle. If the ladder is exhausted and still over ceiling → `metBudget=false` + `explanation` naming the protected floor. Already under ceiling → `swaps=[]`, `metBudget=true`.

### Three golden cases (exact bani)

**A. Over → under.** Cart (individual, no ceremony date): `CEREMONY_TICKET`(15000) + `GOWN_RENTAL`(12000) + `PHOTO_PREMIUM`(56000) + `VIDEO_FULL`(60000). R6 (à-la-carte photo+video) → video −12% = 52800. Total = 15000+12000+56000+52800 = **135800**. Ceiling = **100000**.

- Swap1 `VIDEO_FULL→VIDEO_HIGHLIGHT`: video 35000, R6 −12% = 30800 → total 15000+12000+56000+30800 = 113800; saved **22000**. Still > 100000.
- Swap2 `PHOTO_PREMIUM→PHOTO_STANDARD`: 32000, video 30800 → total 15000+12000+32000+30800 = **89800**; saved **24000**. ≤ 100000 → stop.
- Assert: `metBudget=true`, `summary.total.bani=89800`, `swaps.length=2`, swaps[0]={VIDEO_FULL,VIDEO_HIGHLIGHT,22000}, swaps[1]={PHOTO_PREMIUM,PHOTO_STANDARD,24000}.

**B. Already under.** Cart: `CEREMONY_TICKET`(15000)+`GOWN_RENTAL`(12000)+`PHOTO_BASIC`(18000) = **45000**. Ceiling = **60000**.

- Assert: `metBudget=true`, `swaps.length=0`, `summary.total.bani=45000`.

**C. Impossible without core drops.** Cart: `CEREMONY_TICKET`(15000)+`GOWN_RENTAL`(12000)+4× à-la-carte `EXTRA_GUEST`(R5 10%: 32000→28800)+`PHOTO_PREMIUM`(56000)+`VIDEO_FULL`(R6→52800) = **164600**. Ceiling = **70000**.

- Swap1 video→highlight: 30800 → 142600 (saved 22000).
- Swap2 photo premium→standard: 32000 → 118600 (saved 24000).
- Swap3 photo standard→basic: 18000 → 104600 (saved 14000).
- Swap4 video highlight→drop: video removed, photo basic stays 18000 → 73800 (saved 30800).
- Floor 73800 > 70000, ladder exhausted → `metBudget=false`, `summary.total.bani=73800`, `swaps.length=4`, `explanation` defined (en+ro), and cart still has CEREMONY_TICKET + GOWN_RENTAL + EXTRA_GUEST×4 + PHOTO_BASIC.

---

## 6. Full test matrix (every test asserts exact bani — REAL, no filler)

`money.test.ts`

- `roundBani(0.5) === 1` (half-up, not banker's); `roundBani(1.5) === 2`; `roundBani(2.5) === 3` (banker's would give 2).
- `roundBani(134805.785…)`: assert `163115 - roundBani(163115/1.21) === 28309`.
- `money(12345)` → `{bani:12345, ron:123.45, eur:25}` (mirror of existing).
- `formatMoney(163115,"RON","ro") === "1.631,15 RON"`.
- `formatMoney(163115,"EUR","ro") === "326,23 EUR"` (cent-precise display — deliberately finer than `money(163115).eur === 326`, the whole-euro contract field; assert both in the same test so the divergence is locked in, not "fixed" later).
- `formatMoney(39900,"RON","ro") === "399,00 RON"`.

`engine.individual.test.ts` — bundles

- Essentials only: `total.bani===39900`; `FIXTURE_BUNDLES.BUNDLE_ESSENTIALS.listValueBani===45000`; saving `===5100`; reconstructed component sum `===45000`.
- Classic only: `total.bani===94900`; listValue `110000`; saving `15100`; reconstructed `110000`.
- Grand only: `total.bani===174900`; listValue `213000`; saving `38100`; reconstructed `213000`.
- **Unknown-SKU degradation (individual path):** `bcart({items:[{sku:"NOPE",qty:1}]})` → `lines.length===0`, `total.bani===0`, no throw (mirrors the existing class-scale "unknown-sku totals zero" test; proves the individual resolver skips unresolved SKUs).

`engine.individual.test.ts` — R5 tiers (à-la-carte EXTRA_GUEST, no bundle, + CEREMONY_TICKET auto)

- 3 guests: extra-guest line `24000`, 0% (boundary).
- 4 guests: line `32000→28800` (10%) (boundary just over).
- 5 guests: line `40000→36000` (10%).
- 7 guests: line `56000→47600` (15%) (boundary).
- 8 guests: line `64000→54400` (15%).

`engine.individual.test.ts` — R6 combo

- `PHOTO_STANDARD`(32000)+`VIDEO_FULL`(60000) à-la-carte → video `60000→52800`; photo unchanged.
- Same SKUs but inside `BUNDLE_CLASSIC` (which owns video) → NO −12% (bundle total stays 94900).

`engine.individual.test.ts` — R1/R2/R3/R7/R11

- R1: add any graduate item via `applyMutation(cart,{type:"add",sku:"GOWN_RENTAL"})` → exactly one `CEREMONY_TICKET` (qty 1) auto-present.
- R1+bundle: `applyMutation(emptyCart,{type:"setBundle",bundleId:"BUNDLE_CLASSIC"})` → ceremony count is 1, not 2 (bundle includes it; no extra auto line).
- R2: cart with `GOWN_RENTAL` but ceremony removed → `validate` returns `{rule:"GOWN_REQUIRES_TICKET"}`.
- R3 cascade: `applyMutation(cartWithGown+Hood,{type:"remove",sku:"GOWN_RENTAL"})` → returned cart has neither `GOWN_RENTAL` nor `GOWN_HOOD`; `why` cites the cascade.
- R7: `PHOTO_BOOK` with no photo → `validate` `{rule:"PHOTO_BOOK_REQUIRES_PHOTO"}`; with `PHOTO_BASIC` present → no violation.
- R11: cart with `PHOTO_STANDARD`, `applyMutation(...,{type:"add",sku:"PHOTO_PREMIUM"})` → exactly one photo line (`PHOTO_PREMIUM`), `PHOTO_STANDARD` replaced (no dup).

`engine.individual.test.ts` — R4 after-party

- Missing ticket: cart with `AFTER_PARTY` and no `CEREMONY_TICKET` (construct raw) → `validate` `{rule:"AFTER_PARTY_REQUIRES_TICKET"}`.
- Age < 18: `AFTER_PARTY` with `cart.guestAge=17` → `{rule:"AFTER_PARTY_18_PLUS"}`; `guestAge=18` → no age violation.
- Qty cap: 1 graduate + 2 guests (`EXTRA_GUEST×2`), `AFTER_PARTY` qty 3 → OK; qty 4 → `{rule:"AFTER_PARTY_QTY"}` (4 > 1+2).

`engine.individual.test.ts` — R8 cap (D7)

- 10 à-la-carte guests → no violation (boundary OK), summary computes.
- `applyMutation(cartWith10Guests,{type:"add",sku:"EXTRA_GUEST",qty:1})` → returns `{rule:"GUEST_CAP"}` AND returned cart still has exactly 10 guests (unchanged).
- D7 cap: `BUNDLE_CLASSIC` (2 included) + 8 à-la-carte = 10 → OK; `applyMutation(...,{add EXTRA_GUEST})` → `GUEST_CAP` (bundle guests **do** count toward the cap).
- **D7 R5-exclusion (tier-crossing — the test that actually proves it):** `BUNDLE_CLASSIC` (2 included) + **5** à-la-carte `EXTRA_GUEST`. R8 cap = 2+5 = 7 (OK). R5 threshold uses **only the 5 à-la-carte** → 10% tier → extra-guest line `40000→36000`. If bundle guests were wrongly counted (2+5=7 → 15%), the line would be `34000` — so asserting `36000` catches the misread. (The 8-à-la-carte case above is 15% under _both_ interpretations, so it cannot discriminate; this 5-guest case can.)

`engine.individual.test.ts` — R9 early-bird boundary

- ceremony = now+30d → −5% applied; ceremony = now+29d → NOT applied (assert total differs by exactly `roundBani(subtotal*0.05)`).

`engine.individual.test.ts` — R13 confirm gate

- Unconfirmed cart → `summary.bookingRef` undefined; `validate` includes `{rule:"NOT_CONFIRMED"}` (informational).
- `applyMutation(cart,{type:"confirm",accepted:true})` → returned cart `confirmed===true`, `summary.bookingRef` defined, no `NOT_CONFIRMED`.

`engine.individual.test.ts` — **canonical-worked-example** (test name EXACT)

- Cart: `BUNDLE_CLASSIC` + `EXTRA_GUEST×4` (à-la-carte) + `AFTER_PARTY×3`, `guestAge>=18`, `ceremonyDateISO = now+35d`, confirmed.
- Assert: `summary.subtotal.bani===171700`, `summary.total.bani===163115`, `summary.total.ron===1631.15`, `summary.vat.bani===28309`, `summary.total.eur===326`, `validate` returns `[]`.

`optimize.test.ts` — three cases A/B/C from §5 (exact bani above).

---

## 7. Tasks (TDD — write test, see it fail, implement, see it pass, commit)

> Keep `pnpm verify` green after every task. Run a focused file with `pnpm exec vitest run packages/core/src/<file>`.

### Task 1 — money: roundBani boundary + formatMoney

**Files:** Modify `packages/core/src/money.ts`; Create `packages/core/src/money.test.ts`.

- [ ] **1.1 Write failing tests** (`money.test.ts`):

```ts
import { describe, expect, it } from "vitest";
import { formatMoney, money, roundBani } from "./money";

describe("money core", () => {
  it("roundBani is ROUND_HALF_UP, not banker's", () => {
    expect(roundBani(0.5)).toBe(1);
    expect(roundBani(1.5)).toBe(2);
    expect(roundBani(2.5)).toBe(3); // banker's would give 2
  });
  it("embedded VAT of the canonical total is 28309 bani", () => {
    expect(163115 - roundBani(163115 / 1.21)).toBe(28309);
  });
  it("money() derives RON + EUR half-up", () => {
    expect(money(12345)).toEqual({ bani: 12345, ron: 123.45, eur: 25 });
  });
  it("formatMoney renders ro-style strings", () => {
    expect(formatMoney(163115, "RON", "ro")).toBe("1.631,15 RON");
    expect(formatMoney(163115, "EUR", "ro")).toBe("326,23 EUR");
    expect(formatMoney(39900, "RON", "ro")).toBe("399,00 RON");
  });
});
```

- [ ] **1.2 Run → fail** (`formatMoney` not exported). `pnpm exec vitest run packages/core/src/money.test.ts`.
- [ ] **1.3 Implement `formatMoney`** in `money.ts` (manual grouping — no ICU drift):

```ts
import { EUR_DISPLAY_RATE, type Locale, type Money } from "@venue/contracts";

export function roundBani(n: number): number {
  return Math.floor(n + 0.5);
}
export function money(bani: number): Money {
  return { bani, ron: bani / 100, eur: roundBani(bani / 100 / EUR_DISPLAY_RATE) };
}
export function formatMoney(
  bani: number,
  currency: "RON" | "EUR" = "RON",
  locale: Locale = "ro",
): string {
  const amount = currency === "EUR" ? bani / 100 / EUR_DISPLAY_RATE : bani / 100;
  const cents = roundBani(Math.abs(amount) * 100);
  const intPart = Math.floor(cents / 100).toString();
  const dec = (cents % 100).toString().padStart(2, "0");
  const groupSep = locale === "ro" ? "." : ",";
  const decSep = locale === "ro" ? "," : ".";
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  return `${amount < 0 ? "-" : ""}${grouped}${decSep}${dec} ${currency}`;
}
```

- [ ] **1.4 Run → pass.** Then `pnpm verify`.
- [ ] **1.5 Commit** `feat(core): formatMoney + roundBani half-up boundary tests`.

### Task 2 — fixtures + local types

**Files:** Create `catalog.fixtures.ts`, `types.ts`.

- [ ] **2.1 Write `types.ts`** — `BookingCart`, `EngineOptions`, `Mutation`, `Swap`, `BudgetResult`, `BundleSpec`, `FixtureItem` (CatalogItem + optional `requiresOneOf`). (Shapes per §2/§5.)
- [ ] **2.2 Write `catalog.fixtures.ts`** — `FIXTURE_ITEMS` (§3 table, `as const satisfies`), `FIXTURE_BUNDLES` (§3), `individualCatalog()` returning `{ findItem, bundles }`.
- [ ] **2.3 Write a fixture self-test** in `engine.individual.test.ts` (bundle list-sum reconstruction): for each bundle, sum component `priceBani*qty` from `FIXTURE_ITEMS` and assert `=== listValueBani` and the literal (45000/110000/213000).
- [ ] **2.4 Run → fail then pass** once fixtures exist. Commit `feat(core): individual-flow inline fixtures + local types`.

### Task 3 — computeSummary individual pipeline (bundles, à-la-carte, R5, R6, subtotal, R9, VAT)

**Files:** Modify `engine.ts`, `index.ts`; tests in `engine.individual.test.ts`.

- [ ] **3.1 Write failing golden tests**: bundle-only (Essentials/Classic/Grand totals), R5 tiers (3/4/5/7/8), R6 (à-la-carte vs under-bundle), R9 boundary (29/30 days), and **canonical-worked-example** (§6). Use a `bcart()` helper defaulting `persona:"individual", classSize:1` and an `OPTS = { items: FIXTURE_ITEMS, bundles: FIXTURE_BUNDLES, now: new Date("2026-06-06T00:00:00Z") }`.
- [ ] **3.2 Run → fail** (individual path not implemented).
- [ ] **3.3 Implement** the individual branch of `computeSummary` per §4 (gate on `persona`, keep class-scale path verbatim). Export nothing new yet.
- [ ] **3.4 Run → pass**, including `canonical-worked-example` (171700 / 163115 / vat 28309 / eur 326). `pnpm verify`.
- [ ] **3.5 Commit** `feat(core): individual computeSummary — bundles, R5/R6/R9 discount order, embedded VAT`.

### Task 4 — validate (R2, R3, R4, R7, R8, R13 informational)

**Files:** Modify `engine.ts`; tests in `engine.individual.test.ts`.

- [ ] **4.1 Write failing tests**: R2 gown-without-ticket, R7 photo-book-without-photo, R4 missing-ticket / age<18 / qty>1+guests, R8 cap at 10 (ok) vs over (validate reports `GUEST_CAP`), R13 `NOT_CONFIRMED` when unconfirmed. (Structured `{rule, sku?, message:{en,ro}}`, never thrown.)
- [ ] **4.2 Run → fail.**
- [ ] **4.3 Implement** the individual branch of `validate` (keep class-scale `MIN_PARTICIPANTS` path). Guest counting per DD6.
- [ ] **4.4 Run → pass.** `pnpm verify`.
- [ ] **4.5 Commit** `feat(core): individual validate — R2/R3/R4/R7/R8 structured violations`.

### Task 5 — applyMutation algebra (R1 auto-add, R2/R3 cascade, R8 hard block, R11 swap, R13 confirm)

**Files:** Modify `engine.ts`; tests in `engine.individual.test.ts`.

- [ ] **5.1 Write failing tests**: R1 auto-add, R1 bundle→ceremony=1, R3 cascade removal, R11 tier swap no-dup, R8 11th-guest block (cart unchanged), D7 bundle+8 guests boundary, R13 confirm sets `confirmed`+`bookingRef`.
- [ ] **5.2 Run → fail.**
- [ ] **5.3 Implement** `applyMutation(cart, mutation?, opts?)`: default (no mutation) = recompute+validate (+ individual structural normalise); with a `Mutation`, apply it with rule enforcement and rejection semantics (R8). Keep `applyMutation(cart)` back-compatible for `class_rep` (verify `apps/web` + `packages/ai` typecheck).
- [ ] **5.4 Run → pass.** `pnpm verify` (whole monorepo typechecks — confirms callers unbroken).
- [ ] **5.5 Commit** `feat(core): applyMutation mutation algebra — R1/R3/R8/R11/R13`.

### Task 6 — optimizeForBudget

**Files:** Modify `engine.ts`, `index.ts`; Create `optimize.test.ts`.

- [ ] **6.1 Write failing tests**: cases A (over→under, 135800→89800, 2 swaps), B (already-under, 45000, 0 swaps), C (impossible, floor 73800 > 70000, 4 swaps, explanation, protected items intact).
- [ ] **6.2 Run → fail** (`optimizeForBudget` not exported).
- [ ] **6.3 Implement** per §5; export from `index.ts`.
- [ ] **6.4 Run → pass.** `pnpm verify`.
- [ ] **6.5 Commit** `feat(core): optimizeForBudget value-ranked swaps + golden tests`.

### Task 7 — exports, coverage, contract-changes, ship

- [ ] **7.1** Ensure `index.ts` exports `optimizeForBudget`, `formatMoney`, and the public local types (`BookingCart`, `Swap`, `BudgetResult`, `Mutation`).
- [ ] **7.2** Coverage (C3 fix — a bare path arg only filters _tests_, it does NOT scope coverage and there is no threshold gate). Force every core src file into the denominator and read the real number:
  ```bash
  pnpm exec vitest run --coverage \
    --coverage.include='packages/core/src/**/*.ts' \
    --coverage.exclude='**/*.test.ts' --coverage.exclude='**/index.ts' --coverage.exclude='**/types.ts'
  ```
  Confirm ≥90% statements **and** branches on `engine.ts`, `money.ts`, `catalog.fixtures.ts` from the per-file table. Add REAL tests for any uncovered branch (never add code just to hit %). Do not claim "enforced" — this is a verified read, not a build gate. (Optional, only if it doesn't disturb root `pnpm test`: a `packages/core/vitest.config.ts` with `coverage.thresholds` makes it a hard gate — add only after confirming `pnpm test` from root still passes.)
- [ ] **7.3** Finalise `.context/contract-changes.md` (see §8).
- [ ] **7.4** `pnpm verify` green; confirm `canonical-worked-example` passes to the bani.
- [ ] **7.5** `/ship` PR to `main`.

---

## 8. Contract-consolidation notes (`.context/contract-changes.md`)

Propose (do NOT edit `contracts` here):

- `Cart`: add `guestAge?: number` (R4 18+ attestation) and `confirmed?: boolean` (R13). Currently local `BookingCart`.
- Promote `Swap`, `BudgetResult`, `Mutation` to `@venue/contracts` once the individual flow is shared by I2/I3.
- Move `FIXTURE_ITEMS`/`FIXTURE_BUNDLES` (individual SKUs + bundles, with `requiresOneOf`, `includedGuests`, `ownsPhoto/Video`, `listValueBani`) into `@venue/catalog` (I1) — the engine's `opts.items/bundles` seam makes this a drop-in swap.
- Consider `CatalogItem.requiresOneOf?: string[]` and a `Bundle` type in contracts so bundle composition is typed at the source.

---

## 9. Self-review (run against the I4 spec)

**Spec coverage:** money core ✓ (T1) · applyMutation/computeSummary/validate R1–R13 ✓ (T3–T5) · discount order R10 ✓ (§4/T3) · optimizeForBudget + ≥3 tests ✓ (T6) · Violation[] structured ✓ (T4) · golden snapshots incl. bundle savings, R5 tiers, R6 combo, R8 cap, canonical 163115 ✓ (T2–T5) · ≥90% coverage ✓ (T7) · no other lane needed ✓ (fixtures).

**Placeholder scan:** none — every test lists exact bani; fixture prices fixed in §3.

**Type consistency:** `BookingCart`, `EngineOptions`, `Mutation`, `Swap`, `BudgetResult`, `BundleSpec` defined once in `types.ts` (§2) and reused verbatim in §4–§7. `applyMutation(cart, mutation?, opts?)` signature identical across DD4/T5/§6. `formatMoney(bani, currency, locale)` identical in T1/§6.

**Risk to `main`:** persona gate (DD1) + optional args (DD4) + DI seam (DD3) keep the 5 class-scale tests and all `@venue/core` callers untouched — `pnpm verify` stays green throughout.

---

## 10. Plan review applied (substitute for /autoplan — two independent adversarial reviewers)

A full /autoplan gauntlet (CEO/Design/DX + Codex dual voices + interactive gates) is mismatched to a pure, spec-pinned math engine with no UI/DX surface, so the plan was instead reviewed by two independent adversarial subagents (a correctness/numbers lens and an architecture/regression-risk lens). Outcome:

- **All bani figures verified** independently (canonical 163115 / VAT 28309 / EUR 326; bundle sums 45000/110000/213000 + savings; R5 tiers; R6; optimize A/B/C intermediates). No arithmetic errors.
- **C1 (CRITICAL) fixed** — fixtures typed as local `FixtureItem[]`, no `as const satisfies CatalogItem[]` (§3).
- **C2 (CRITICAL) fixed** — explicit `noUncheckedIndexedAccess` guard-every-lookup constraint added (§1).
- **C3 (claim) fixed** — real scoped coverage command, dropped the false "enforced" wording (§7.2).
- **D7 test strengthened** — tier-crossing cart (Classic + 5 à-la-carte) now actually proves bundle guests are excluded from R5 (§6).
- **Decisions documented** — R9 date-only gate, R4 total-guest cap basis, EUR dual-representation (§1); added an individual-path unknown-SKU degradation test (§6); `subtotal` per-persona semantics logged in contract-changes.md.

Verdict after fixes: numerically correct and architecturally safe to implement; the persona gate + optional-arg back-compat + `BookingCart` assignability empirically preserve the 5 existing tests and all `@venue/core` callers.
