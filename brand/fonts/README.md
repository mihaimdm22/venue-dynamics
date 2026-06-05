# Apogee — Typefaces

All three brand fonts are free (SIL OFL) and load without vendoring here — use
Google Fonts / `next/font` (see [`../typography/next-font.ts`](../typography/next-font.ts)).
This folder exists for teams who prefer to self-host.

| Role               | Font                 | Source                                          |
| ------------------ | -------------------- | ----------------------------------------------- |
| Display / wordmark | **Playfair Display** | fonts.google.com/specimen/Playfair+Display      |
| UI / body          | **Inter**            | fonts.google.com/specimen/Inter · rsms.me/inter |
| Data / mono        | **JetBrains Mono**   | fonts.google.com/specimen/JetBrains+Mono        |

The wordmark in `../logo/apogee-wordmark.svg` is **outlined** (Playfair Display 600),
so it renders identically without the font installed.

## To self-host

Download the families above (woff2), drop them here, and replace the `@import` in
`../typography/apogee-type.css` with local `@font-face` rules. In Next.js, prefer
`next/font/google` (already configured) — it self-hosts automatically at build time.
All three cover Romanian `ș`/`ț` (use the `latin-ext` subset).
