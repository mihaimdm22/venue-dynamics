# Apogee — Color System

> Night sky → the glow at the peak. Deep cosmic ink carries the brand; a warm
> gold→coral **Apogee Glow** marks the high point of every event. Premium and
> celebratory at once — black-tie gala _and_ cap toss.

All values are verified for WCAG 2.1 contrast (see [Accessibility](#accessibility)).
Machine-readable tokens: [`apogee-colors.css`](./apogee-colors.css) ·
[`apogee-colors.json`](./apogee-colors.json) ·
[`tailwind-colors.cjs`](./tailwind-colors.cjs) ·
[`apogee-colors.scss`](./apogee-colors.scss).

---

## 1. Core brand colors

| Token             | Swatch | HEX       | RGB           | HSL          | CMYK (approx) |
| ----------------- | ------ | --------- | ------------- | ------------ | ------------- |
| **Apogee Ink**    | ⬛     | `#0B1020` | 11, 16, 32    | 226° 49% 8%  | 66 50 0 87    |
| **Apogee Violet** | 🟪     | `#5B4BE6` | 91, 75, 230   | 246° 76% 60% | 60 67 0 10    |
| **Apogee Gold**   | 🟨     | `#FFC15E` | 255, 193, 94  | 37° 100% 68% | 0 24 63 0     |
| **Apogee Coral**  | 🟥     | `#FF6B6B` | 255, 107, 107 | 0° 100% 71%  | 0 58 58 0     |
| **Paper**         | ⬜     | `#F6F7FB` | 246, 247, 251 | 228° 33% 97% | 2 1 0 2       |
| **White**         | ⬜     | `#FFFFFF` | 255, 255, 255 | 0° 0% 100%   | 0 0 0 0       |

**Roles:** Ink = primary dark surface + text on light. Violet = primary brand /
interactive. Gold = the apex accent (highlights, the "peak" moment). Coral =
secondary accent / warmth. CMYK is an unmanaged approximation — convert through
your output profile (e.g. FOGRA39 / GRACoL) for production print.

---

## 2. Full ramps

Each ramp runs light→dark. **Bold** = the on-brand anchor step.

### Violet (primary brand)

| 50        | 100       | 200       | 300       | 400       | **500**       | 600       | 700       | 800       | 900       |
| --------- | --------- | --------- | --------- | --------- | ------------- | --------- | --------- | --------- | --------- |
| `#EFEDFE` | `#DCD8FC` | `#BDB4F9` | `#9C8FF4` | `#7C6CF0` | **`#5B4BE6`** | `#4C3CD0` | `#3D2FB0` | `#2E2470` | `#211A52` |

`600` is the primary **action** color on light backgrounds (AAA on white). `300`
is the link/interactive color on dark backgrounds.

### Gold (apex accent)

| 50        | 100       | 200       | 300       | **400**       | 500       | 600       | 700       |
| --------- | --------- | --------- | --------- | ------------- | --------- | --------- | --------- |
| `#FFF6E6` | `#FFE9C2` | `#FFD98F` | `#FFC95C` | **`#FFC15E`** | `#F5A623` | `#D8860B` | `#A8650A` |

Gold is an **accent, not a text color on white** (fails AA as small text). For
gold-toned _text_ on light, use `700` (`#A8650A`, AA). Ink-on-gold is AAA.

### Coral (secondary accent)

| 300       | 400       | **500**       | 600       | 700       |
| --------- | --------- | ------------- | --------- | --------- |
| `#FFB1A6` | `#FF8A5E` | **`#FF6B6B`** | `#E5484D` | `#B42318` |

### Neutral / Slate (cool, blue-tinted to harmonize with violet)

| 0         | 50        | 100       | 200       | 300       | 400       | 500       | 600       | 700       | 800       | 850       | 900       | 950       |
| --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- | --------- |
| `#FFFFFF` | `#F6F7FB` | `#EEF0F6` | `#D4D8E6` | `#AEB4CC` | `#818AA8` | `#5A6488` | `#3D466F` | `#2B3358` | `#1E2547` | `#161C3A` | `#11162E` | `#0B1020` |

---

## 3. Semantic colors

| Role        | Light bg use                        | Dark bg use | Notes                                                          |
| ----------- | ----------------------------------- | ----------- | -------------------------------------------------------------- |
| **Success** | `#0E7A50` (text) / `#1FA971` (fill) | `#42E29B`   | "Confirmed", booking complete                                  |
| **Warning** | `#A8650A` (text) / `#E8A33D` (fill) | `#F4B45F`   | **Estimate** flags (e.g. consumption venues)                   |
| **Error**   | `#B42318` (text) / `#E5484D` (fill) | `#FF8A8A`   | Validation violations — always also labelled, never color-only |
| **Info**    | `#4C3CD0`                           | `#9C8FF4`   | Neutral system messages = brand violet                         |

> Accessibility rule: never encode meaning by color alone. Discount lines,
> estimates, and violations carry a text label + icon as well as color.

---

## 4. Gradients

| Name            | Definition                                                       | Use                                                 |
| --------------- | ---------------------------------------------------------------- | --------------------------------------------------- |
| **Apogee Glow** | `linear-gradient(135deg, #FFC15E 0%, #FF6B6B 100%)`              | The apex point, accent flourishes, CTAs (sparingly) |
| **Cosmos**      | `linear-gradient(160deg, #0B1020 0%, #2E2470 60%, #4C3CD0 100%)` | Hero / dark section backgrounds                     |
| **Aurora**      | `linear-gradient(120deg, #5B4BE6 0%, #FF6B6B 55%, #FFC15E 100%)` | Energetic accents, data viz, social headers         |

Radial form of the Glow is the logo's apogee point:
`radial-gradient(circle at 50% 42%, #FFE6B0, #FFC15E 45%, #FF6B6B 100%)`.

---

## 5. Theme mapping (semantic tokens)

| Token                 | Light     | Dark      |
| --------------------- | --------- | --------- |
| `--apg-bg`            | `#FFFFFF` | `#0B1020` |
| `--apg-surface`       | `#FFFFFF` | `#161C3A` |
| `--apg-surface-muted` | `#F6F7FB` | `#1E2547` |
| `--apg-fg`            | `#0B1020` | `#F6F7FB` |
| `--apg-fg-muted`      | `#5A6488` | `#AEB4CC` |
| `--apg-border`        | `#D4D8E6` | `#2B3358` |
| `--apg-brand`         | `#5B4BE6` | `#7C6CF0` |
| `--apg-brand-strong`  | `#4C3CD0` | `#5B4BE6` |
| `--apg-accent`        | `#FFC15E` | `#FFC15E` |
| `--apg-ring`          | `#5B4BE6` | `#9C8FF4` |

---

## 6. Accessibility

Verified contrast ratios (WCAG 2.1). "AA" = ≥4.5 (normal text), "AAA" = ≥7,
"AA-large" = ≥3 (≥18.66px bold / ≥24px).

| Foreground on background                        | Ratio | Grade |
| ----------------------------------------------- | ----- | ----- |
| Ink `#0B1020` on White                          | 18.93 | AAA   |
| Slate-500 `#5A6488` on White (secondary text)   | 5.81  | AA    |
| Violet-600 `#4C3CD0` on White (links/buttons)   | 7.33  | AAA   |
| White on Violet-600 (primary button)            | 7.33  | AAA   |
| White on Violet-500 `#5B4BE6`                   | 5.84  | AA    |
| Ink on Gold-400 `#FFC15E` (accent button)       | 11.76 | AAA   |
| Paper `#F6F7FB` on Ink-950 (body on dark)       | 17.68 | AAA   |
| Slate-300 `#AEB4CC` on Ink-950 (secondary dark) | 9.20  | AAA   |
| Violet-300 `#9C8FF4` on Ink-950 (links dark)    | 6.90  | AA    |
| Gold-400 on Ink-950                             | 11.76 | AAA   |
| Success-300 `#42E29B` on Ink-950                | 11.34 | AAA   |
| Warning-700 `#A8650A` on White                  | 4.63  | AA    |

**Large-text / non-text only** (do not use for body text):
Slate-400 `#818AA8` on White = 3.42 · Error-500 `#E5484D` on White = 3.91 ·
Success-500 `#1FA971` on White = 3.01. For small text use the darker `700` step.

---

## 7. Do / Don't

- ✅ Lead with Ink + Paper; let Violet carry interaction; reserve Gold for the
  _peak_ (one focal accent per view), not as a flat fill everywhere.
- ✅ Use the **Cosmos** gradient for hero/dark moments; **Glow** only on the apex.
- ❌ Don't put Gold or Coral text on white at body size (use the `700` step).
- ❌ Don't sum meaning into color alone (label estimates/errors/discounts).
- ❌ Don't tint the Ink with warm grays — neutrals are intentionally cool.
