# Apogee — Brand & Media Kit

**Apogee** is the event experience platform by **Venew Dynamics**.
_Every event has a peak._ This folder is the complete brand system — strategy,
identity, design tokens, and the press/media kit.

> **Start here:** open [`guide/apogee-brand-guide.pdf`](./guide/apogee-brand-guide.pdf)
> (or [`guide/brand-guide.html`](./guide/brand-guide.html)) for the visual guide.
> Read [`brand-guidelines.md`](./brand-guidelines.md) for the rules.

## At a glance

|                |                                                                     |
| -------------- | ------------------------------------------------------------------- |
| Name / company | **Apogee** · by **Venew Dynamics**                                  |
| Tagline        | _Every event has a peak._                                           |
| Core colors    | Ink `#0B1020` · Violet `#5B4BE6` · Gold `#FFC15E` · Coral `#FF6B6B` |
| Type           | Playfair Display (display) · Inter (UI) · JetBrains Mono (data)     |
| Logo idea      | An orbit rising to a luminous **apogee** point                      |

## Folder map

| Folder / file                                  | What's inside                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| [`brand-guidelines.md`](./brand-guidelines.md) | The brand book — strategy, voice, naming, logo rules                            |
| [`logo/`](./logo/)                             | Mark, wordmark, lockups — SVG, in color / mono / inverse, horizontal & stacked  |
| [`favicon/`](./favicon/)                       | `favicon.svg` + **`favicon.ico`**, apple-touch, PWA 192/512, maskable, manifest |
| [`color/`](./color/)                           | `colors.md` + tokens: CSS vars, JSON, Tailwind preset, SCSS (WCAG-verified)     |
| [`typography/`](./typography/)                 | `typography.md` + type CSS + Next.js `next/font` setup                          |
| [`foundations/`](./foundations/)               | Spacing, grid, radius, elevation, motion (+ CSS tokens)                         |
| [`media-kit/`](./media-kit/)                   | Fact sheet, boilerplate (EN/RO), what-we-offer, press release, bios             |
| [`marketing/`](./marketing/)                   | Messaging, tagline system, pitches, social/ad copy, email signature             |
| [`social/`](./social/)                         | Avatar, OG share card, banner/cover (+ specs)                                   |
| [`guide/`](./guide/)                           | Rendered brand guide — HTML + PDF                                               |
| [`fonts/`](./fonts/)                           | Typeface sourcing notes (fonts load via Google Fonts / `next/font`)             |

## For developers

```ts
// fonts
import { display, sans, mono } from "./brand/typography/next-font";
```

```js
// tailwind.config.js
const apogee = require("./brand/color/tailwind-colors.cjs");
module.exports = { presets: [apogee] };
```

- Import [`color/apogee-colors.css`](./color/apogee-colors.css) +
  [`foundations/apogee-foundations.css`](./foundations/apogee-foundations.css) at the root
  for `var(--apg-*)` tokens (light + dark themes included).
- Favicons: copy [`favicon/`](./favicon/) per its [README](./favicon/README.md) `<head>` snippet.

## For press / partners

Everything in [`media-kit/`](./media-kit/). Logos for press:
`logo/apogee-logo-horizontal.svg` (light) and `-inverse.svg` (dark).

## Before publishing — fill placeholders

Website URL, contact email, HQ/city, founded year, launch date, founder names &
headshots, and any partner (Star Global Academic) quote. Search the kit for
`[brackets]`.

## How assets were produced

SVGs hand-authored; wordmark outlined from Playfair Display via fontTools; raster
icons + `.ico` via `rsvg-convert` + ImageMagick; the guide PDF via headless Chrome.
Regeneration commands are in each folder's README.

_Version 1.0 — built for hack a ton 2026, ready to grow into the platform._
