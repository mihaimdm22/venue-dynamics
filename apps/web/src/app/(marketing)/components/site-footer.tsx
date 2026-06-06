import Link from "next/link";

import { ApogeeWordmark } from "@/components/brand/apogee-mark";

import type { Locale } from "../content";
import { marketingContent } from "../content";

export function SiteFooter({ locale = "en" as Locale }: { locale?: Locale }) {
  const { footer, nav } = marketingContent[locale];
  return (
    <footer className="apg-cosmos px-6 py-14">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-10 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-sm text-white">
          <ApogeeWordmark brand={nav.brand} />
          <p className="apg-display mt-4 text-xl">{footer.tagline}</p>
          <p className="mt-3 text-sm text-[var(--apg-slate-300)]">{footer.rights}</p>
        </div>

        <nav aria-label="Footer" className="flex flex-col gap-3">
          {footer.links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-[var(--apg-slate-200)] transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mx-auto mt-12 max-w-[1100px] border-t border-white/10 pt-6">
        <p className="text-sm text-[var(--apg-slate-300)]">{footer.attribution}</p>
      </div>
    </footer>
  );
}
