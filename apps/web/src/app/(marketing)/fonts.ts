// Apogee marketing fonts (local to the (marketing) route group — does NOT touch the
// root layout). Mirrors brand/typography/next-font.ts: self-hosted via next/font to
// avoid layout shift + external requests. The font CSS variables are applied to the
// .apg-marketing wrapper in (marketing)/layout.tsx and consumed by marketing.css.
import { Inter, JetBrains_Mono, Sora } from "next/font/google";

// Midnight Neon display face (matches brand/apogee-neon-rebrand.html). Sora ships latin-ext
// so Romanian diacritics (ă/â/î/ș/ț) render in headings on the RO-default landing.
export const display = Sora({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700", "800"],
  variable: "--apg-font-display",
  display: "swap",
});

export const sans = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--apg-font-sans",
  display: "swap",
});

export const mono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700"],
  variable: "--apg-font-mono",
  display: "swap",
});

export const fontVariables = `${display.variable} ${sans.variable} ${mono.variable}`;
