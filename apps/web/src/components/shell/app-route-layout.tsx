import type { Locale } from "@venue/contracts";
import { getLocale } from "next-intl/server";
import type { ReactNode } from "react";

import { AppShell } from "./app-shell";

/**
 * Chrome for the APP surfaces (concierge, admin, order): the I3 AppShell — skip link, app-switcher
 * nav, Toaster. Scoped to the app route groups so the public marketing landing (which renders its
 * own SiteHeader) does not get a second navigation bar stacked on top of it.
 */
export async function AppRouteLayout({ children }: { children: ReactNode }) {
  const locale = (await getLocale()) as Locale;
  return <AppShell locale={locale}>{children}</AppShell>;
}
