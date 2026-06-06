# M1 — Engine Hero Math (plan)

## Scope (one paragraph)

I own `packages/core/**` — specifically `computeClassScale` in `engine.ts`, its golden tests in
`engine.test.ts`, and any `money.ts` helpers I need — plus **one** optional field
`artistSlug?: string | null` added directly to `Cart` in `packages/contracts/src/index.ts` (core is
the sole consumer; the proposal-queue does not propagate across workspaces, so I edit the contract
directly and record it in `.context/contract-changes.md`). I do **not** touch `packages/ai` (M2 calls
me), the chat route, `concierge-client.tsx` (M3), the order page (M4), catalog **data** values
(I read `THRESHOLDS`, `ARTISTS`, `findArtist` from `@venue/catalog` but never edit them), or any
admin/DB code (F1 owns the DB read path; I only consume the `Cart` shape).

## Canonical GC-R1 cart (pinned by hand, confirmed in node)

Class: `liceu`, EXPERT + OUTDOOR + BANQUET(560/attendee) + AFTERPARTY, 150 graduates.

| SKU        | unit         | bani  | RON/grad |
| ---------- | ------------ | ----- | -------- |
| PKG_EXPERT | per_graduate | 20000 | 200      |
| OUTDOOR    | per_graduate | 8000  | 80       |
| BANQUET    | per_attendee | 56000 | 560      |
| AFTERPARTY | per_graduate | 5000  | 50       |

- Base per-grad = 890 RON → **133,500 RON** total (13,350,000 bani, vat 2,316,942). Live band
  **INCLUDED (≥150) → +0 marginal** (the coach moment).
- `+ Antonia` (€7,500): `roundBani(750000 × 5.0 / 150) = 25000 bani = 250 RON/grad` →
  1,140 RON/grad → **171,000 RON** (17,100,000 bani, vat 2,967,769).
- Bump to 200 grads → national artist **INCLUDED (≥200)**; `INNA` (€22,000) as a **paid** headliner =
  `roundBani(2200000 × 5.0 / 200) = 55000 bani = 550 RON/grad`. (Base 200-grad = 178,000;
  - INNA line 110,000 → 288,000 RON total.)

`feeEurCents × EUR_DISPLAY_RATE` is already integer **bani** (euro-cents × RON/EUR = RON×100 = bani),
so the formula divides cleanly by `classSize`.

## Design decisions

1. **Threshold unlocks (deliverable 1).** Read `THRESHOLDS` from `@venue/catalog`. For the
   `class_rep` path, when `classSize ≥ liveBandIncludedMinGraduates (150)` append a **0-bani** coach
   line: `appliedRules: ["THRESHOLD_LIVE_BAND_INCLUDED"]`, `why: "Live band INCLUDED at 150
graduates."`. When `classSize ≥ nationalArtistIncludedMinGraduates (200)` append a 0-bani line:
   `appliedRules: ["THRESHOLD_NATIONAL_ARTIST_INCLUDED"]`, `why: "National artist INCLUDED at 200
graduates."`. Never negative, never hidden — they sit in `lines` at `lineTotal = money(0)` so the
   subtotal/total/perGraduate are unchanged and M2/the card can render "INCLUDED at 150".

2. **Artist economics (deliverable 2).** When `cart.artistSlug` is set and `findArtist(slug)`
   resolves, charge it as a `per_graduate` line: `unitPrice = money(costPerGradBani)`,
   `lineTotal = money(costPerGradBani × classSize)` where
   `costPerGradBani = roundBani(feeEurCents × EUR_DISPLAY_RATE / classSize)`, `appliedRules:
["ARTIST_ECONOMICS"]`. **Exception** — the one _complimentary_ act with a concrete slug is the
   live band: if `slug === "live-band"` and `classSize ≥ 150`, it is the included act → a 0-bani line
   (`appliedRules: ["THRESHOLD_LIVE_BAND_INCLUDED"]`), no charge. Named national headliners
   (Antonia, INNA) are **always paid** — that is what the canonical 171,000 / 550-per-grad numbers
   assert, and the "national artist INCLUDED" line is the marketing/coach benefit, not a discount on
   the specific premium artist the class chooses. (I deliberately do **not** add the catalog's noted
   "min 250 RON/abs" floor — it is not in the M1 deliverables and the canonical fees already clear
   it; the formula is implemented exactly as specified.)

3. **Cart field (deliverable 3).** Add `artistSlug?: string | null` to `Cart`. A plain `Cart`
   without it stays valid (optional) so no lane breaks. Guard `null` / `undefined` / unknown slug →
   no artist line (degrade, never throw). Record the change in `.context/contract-changes.md`.

4. **Golden test (deliverable 4, TDD-first).** Write the canonical GC-R1 golden FIRST: assert
   133,500 RON / 890 per-grad with the live-band INCLUDED rule present and +0 marginal; `+Antonia`
   → 171,000 / 1,140 with the Antonia line at 250 RON/grad; the 200-grad national-artist-INCLUDED
   case + INNA paid headliner = 550 RON/grad. Assert literal VAT (2,316,942 / 2,967,769) in the
   existing test's style. **Rename** the mis-named `"GC-R1 = 42,000"` test to
   `"EXPERT + outdoor only (not GC-R1) = 42,000 RON"` — it is a different cart (no banquet/
   afterparty) — keep it, and make the canonical golden the single gate.

## Steps

1. Plan + `/autoplan` review; apply approved decisions.
2. TDD: add the canonical golden to `engine.test.ts` (red), rename the 42,000 test.
3. Implement threshold lines + artist economics in `computeClassScale`; add `Cart.artistSlug?`.
4. `pnpm verify` green; confirm only owned files changed (+ the one contract field + the changelog).
5. `/ship` → PR to `main` (no auto-merge), calling out the `Cart.artistSlug` contract change.
