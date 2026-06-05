import type { Metadata } from "next";

import { About } from "./components/about";
import { Everything } from "./components/everything";
import { Hero } from "./components/hero";
import { Market } from "./components/market";
import { SiteFooter } from "./components/site-footer";
import { SiteHeader } from "./components/site-header";
import { Story } from "./components/story";
import { Team } from "./components/team";
import { defaultLocale, marketingContent } from "./content";

const { meta } = marketingContent[defaultLocale];

export const metadata: Metadata = {
  // Placeholder canonical origin (see brand/media-kit/fact-sheet.md) so OG/Twitter
  // image URLs resolve absolutely. Swap to the real domain at launch.
  metadataBase: new URL("https://apogee.events"),
  title: meta.title,
  description: meta.description,
  openGraph: {
    title: meta.title,
    description: meta.description,
    siteName: "Apogee",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: meta.title,
    description: meta.description,
  },
};

export default function Landing() {
  const locale = defaultLocale;
  return (
    <>
      <SiteHeader locale={locale} />
      <main>
        <Hero locale={locale} />
        <About locale={locale} />
        <Story locale={locale} />
        <Market locale={locale} />
        <Everything locale={locale} />
        <Team locale={locale} />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
