// Apogee design tokens — the typed single source of truth (Venew Dynamics).
// Tailwind v4 is CSS-first: apps/web/src/app/globals.css mirrors these values in
// its @theme block. JS/TS consumers (charts, canvas, tests) import from here so
// brand values live in exactly one place. Sourced from brand/color/apogee-colors.json.
import colors from "../../brand/color/apogee-colors.json";

export const apogeeTheme = {
  name: "Apogee",
  company: "Venew Dynamics",
  tagline: "Every event has a peak.",
  colors: {
    violet: colors.violet,
    gold: colors.gold,
    coral: colors.coral,
    slate: colors.slate,
    semantic: colors.semantic,
    theme: colors.theme, // { light, dark } semantic tokens
  },
  gradients: colors.gradients,
  fonts: {
    display: "var(--apg-font-display), Georgia, 'Times New Roman', serif",
    sans: "var(--apg-font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
    mono: "var(--apg-font-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
  radius: {
    xs: "4px",
    sm: "8px",
    md: "12px",
    lg: "16px",
    xl: "24px",
    "2xl": "32px",
    full: "9999px",
  },
} as const;

export type ApogeeTheme = typeof apogeeTheme;
