import "./marketing.css";

import type { ReactNode } from "react";

import { fontVariables } from "./fonts";

// Additive route-group layout (LANE I5). Nests INSIDE the root layout — it does NOT
// render <html>/<body> (I3 owns those). It scopes the Apogee fonts + brand tokens to
// the marketing tree via the .apg-marketing wrapper, so nothing leaks to other routes.
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return <div className={`apg-marketing ${fontVariables}`}>{children}</div>;
}
