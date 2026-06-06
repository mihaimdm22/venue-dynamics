import "./globals.css";

import type { Locale } from "@venue/contracts";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { SITE_URL } from "@/lib/site-url";

import { display, mono, sans } from "./fonts";

export const metadata: Metadata = {
  // Absolute base for OG/social image URLs — env-driven with a prod fallback (see lib/site-url).
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Apogee — the event experience platform",
    template: "%s · Apogee",
  },
  description:
    "Apogee plans any event in a single conversation — the right package, honest math, a clear itemized plan. By Venew Dynamics.",
  applicationName: "Apogee",
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Apogee — every event has a peak",
    description: "Plan any event in one conversation. By Venew Dynamics.",
    siteName: "Apogee",
    type: "website",
    images: [{ url: "/apogee-og.png", width: 1200, height: 630, alt: "Apogee" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1020",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = (await getLocale()) as Locale;
  const messages = await getMessages();
  return (
    // No `dark` on <html>: body stays light so legacy pages remain legible; the nav scopes its own dark.
    <html lang={locale} className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        {/* The app-switcher chrome (AppShell) lives in the (class)/(admin)/order route-group
            layouts; the public marketing landing renders its own SiteHeader. Keeping it out of the
            root layout prevents a second navigation bar from stacking on top of the landing. */}
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
