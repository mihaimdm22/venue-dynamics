// Apogee — Next.js font setup (App Router). Self-hosts via next/font to avoid
// layout shift and external requests. Drop into app/fonts.ts and spread the
// CSS variables onto <html>.
import { Playfair_Display, Inter, JetBrains_Mono } from "next/font/google";

export const display = Playfair_Display({
  subsets: ["latin", "latin-ext"], // latin-ext = Romanian ș/ț
  weight: ["400", "500", "600", "700"],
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

// app/layout.tsx:
//   import { display, sans, mono } from "./fonts";
//   <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
//   then in globals.css: body { font-family: var(--apg-font-sans); }
