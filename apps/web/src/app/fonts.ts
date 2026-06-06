// Apogee fonts — loaded ONCE at the root layout and applied to <body>, so every route
// group (marketing, concierge, admin, order) shares the same self-hosted typography with
// no layout shift or external requests. The font CSS variables feed globals.css.
import { Inter, JetBrains_Mono, Playfair_Display } from "next/font/google";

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

export const fontVariables = `${display.variable} ${sans.variable} ${mono.variable}`;
