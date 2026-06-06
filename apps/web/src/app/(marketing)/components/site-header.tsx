import { Button } from "@venue/ui";
import Link from "next/link";

import type { Locale } from "../content";
import { marketingContent } from "../content";
import { ApogeeWordmark } from "./apogee-mark";
import { MobileNav } from "./mobile-nav";

export function SiteHeader({ locale = "en" as Locale }: { locale?: Locale }) {
  const { nav, hero } = marketingContent[locale];
  return (
    <header className="apg-cosmos sticky top-0 z-50 border-b border-white/10">
      <div className="relative mx-auto flex max-w-[1100px] items-center justify-between px-6 py-4">
        <Link href="/" aria-label={`${nav.brand} — home`} className="text-white">
          <ApogeeWordmark brand={nav.brand} />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {nav.links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[var(--apg-slate-200)] transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          <Button
            asChild
            className="rounded-[var(--apg-radius-full)] bg-[var(--apg-violet)] font-semibold text-white hover:bg-[var(--apg-violet-strong)] hover:text-white"
          >
            <Link href="/concierge">{hero.ctaPrimary}</Link>
          </Button>
        </nav>

        <MobileNav links={nav.links} menuLabel={nav.menuLabel} />
      </div>
    </header>
  );
}
