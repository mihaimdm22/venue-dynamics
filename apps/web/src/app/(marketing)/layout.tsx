import type { ReactNode } from "react";

// The Apogee design system (tokens, fonts, helpers) is now global — loaded once at the root
// layout (globals.css + fonts on <body className="apg ...">). This route group keeps a wrapper
// only as a styling hook for any marketing-specific overrides.
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return <div className="apg-marketing">{children}</div>;
}
