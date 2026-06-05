# Apogee — Typography

A two-voice system: an editorial serif for the _moment_, a clean grotesque for
the _work_, and a precise mono for the _numbers_ (prices, totals, booking refs —
the trust surface of the product).

| Role                    | Typeface             | Why                                                                         | License        |
| ----------------------- | -------------------- | --------------------------------------------------------------------------- | -------------- |
| **Display / headlines** | **Playfair Display** | High-contrast serif; premium, celebratory, editorial. Matches the wordmark. | SIL OFL (free) |
| **UI / body**           | **Inter**            | Neutral, hyper-legible, tabular figures, superb at small sizes.             | SIL OFL (free) |
| **Data / mono**         | **JetBrains Mono**   | Tabular, unambiguous; the "engine receipt" voice for money & refs.          | SIL OFL (free) |

All three cover **Romanian** comma-below diacritics (`ș` U+0219, `ț` U+021B) —
required for the EN/RO product. _Alternative display face if a more contemporary
feel is wanted later: **Fraunces** (variable, same family of vibe)._

Fallback stacks:

```
--apg-font-display: "Playfair Display", Georgia, "Times New Roman", serif;
--apg-font-sans:    "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
--apg-font-mono:    "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
```

---

## Type scale

Base 16px. Display sizes are fluid (`clamp()`); see `apogee-type.css` for the
ready utility classes (`.apg-display-2xl` … `.apg-overline`).

| Token         | Face / weight      | Size (px / rem) | Line height | Tracking      | Use                         |
| ------------- | ------------------ | --------------- | ----------- | ------------- | --------------------------- |
| `display-2xl` | Playfair 600       | 72 / 4.5        | 1.04        | −0.02em       | Hero                        |
| `display-xl`  | Playfair 600       | 60 / 3.75       | 1.05        | −0.02em       | Section hero                |
| `display-lg`  | Playfair 600       | 48 / 3.0        | 1.08        | −0.015em      | Big statements, pull quotes |
| `h1`          | Playfair 600       | 36 / 2.25       | 1.15        | −0.01em       | Page title                  |
| `h2`          | Inter 700          | 30 / 1.875      | 1.20        | −0.01em       | Section title               |
| `h3`          | Inter 600          | 24 / 1.5        | 1.30        | 0             | Subsection                  |
| `h4`          | Inter 600          | 20 / 1.25       | 1.35        | 0             | Card title                  |
| `body-lg`     | Inter 400          | 18 / 1.125      | 1.60        | 0             | Lead paragraph              |
| `body`        | Inter 400          | 16 / 1.0        | 1.60        | 0             | Default body                |
| `body-sm`     | Inter 400          | 14 / 0.875      | 1.55        | 0             | Secondary                   |
| `caption`     | Inter 500          | 12 / 0.75       | 1.40        | +0.01em       | Labels, meta                |
| `overline`    | Inter 600          | 12 / 0.75       | 1.0         | +0.14em ᴜᴘᴘᴇʀ | Eyebrows, kickers           |
| `data`        | JetBrains Mono 500 | 14–16           | 1.4         | 0             | Prices, totals, `SGA-7F3K`  |

**Weights in use** — Playfair: 400/500/**600**/700. Inter: **400**/500/**600**/700.
JetBrains Mono: 400/**500**/700.

---

## Usage rules

- **Playfair for the moment, not the machine.** Hero lines, the name, big numbers,
  one pull quote per page. Never for body copy, buttons, form labels, or anything
  below ~24px — its hairlines get fragile and hurt legibility.
- **Inter does the work.** All UI, body, navigation, buttons (Inter 600), forms.
- **JetBrains Mono for anything that must be _trusted as exact_** — line-item
  prices, subtotals, the grand total, booking references, dates. Always
  `font-variant-numeric: tabular-nums` so digits align in the order summary.
- **One display moment per view.** Competing 48px+ serifs flatten the hierarchy.
- **Measure:** body line length 60–75 characters.
- **Romanian:** keep correct comma-below `ș`/`ț`; don't substitute cedilla forms.

## Pairing example

> **Display (Playfair 600):** _Every event has a peak._
> **Body (Inter 400):** Tell Apogee what you're planning. It assembles the right
> package, keeps the math honest, and hands back a clear, itemized summary.
> **Data (JetBrains Mono):** `Total 8,120 RON · Ref SGA-7F3K`

Files: [`apogee-type.css`](./apogee-type.css) (utilities + scale) ·
[`next-font.ts`](./next-font.ts) (Next.js `next/font` setup).
