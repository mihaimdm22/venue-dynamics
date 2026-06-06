import Link from "next/link";

import { ApogeeWordmark } from "@/components/brand/apogee-mark";
import { CtaLink } from "@/components/brand/cta-link";

const NAV = [
  { label: "Concierge", href: "/concierge" },
  { label: "Admin", href: "/admin" },
];

/**
 * Slim app-wide header in the Apogee cosmos style. Shared by the concierge, admin and order
 * route groups so the whole product feels like one site. `variant="minimal"` renders just the
 * wordmark (used on the public, shareable order page).
 */
export function AppHeader({ variant = "full" }: { variant?: "full" | "minimal" }) {
  return (
    <header className="apg-cosmos sticky top-0 z-50 border-b border-white/10">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between px-6 py-3">
        <Link href="/" aria-label="Apogee — home" className="text-white">
          <ApogeeWordmark brand="Apogee" />
        </Link>

        {variant === "full" ? (
          <nav aria-label="Primary" className="flex items-center gap-6">
            {NAV.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="hidden text-sm font-medium text-[var(--apg-slate-200)] transition-colors hover:text-white sm:inline"
              >
                {link.label}
              </Link>
            ))}
            <CtaLink href="/concierge" variant="primary">
              Start planning
            </CtaLink>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
