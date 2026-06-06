import type { Locale } from "@venue/contracts";
import { Toaster } from "@venue/ui";
import type { ReactNode } from "react";

import { AppNav } from "@/components/nav/app-nav";

export function AppShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="bg-primary text-primary-foreground sr-only rounded-md px-4 py-2 focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50"
      >
        Skip to content
      </a>
      <AppNav locale={locale} />
      <div id="main-content">{children}</div>
      <Toaster />
    </>
  );
}
