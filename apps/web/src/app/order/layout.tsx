import type { ReactNode } from "react";

import { AppHeader } from "@/components/shell/app-header";

/** Minimal Apogee shell for the public, shareable order page — wordmark only, no footer. */
export default function OrderLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader variant="minimal" />
      <div className="flex-1">{children}</div>
    </div>
  );
}
