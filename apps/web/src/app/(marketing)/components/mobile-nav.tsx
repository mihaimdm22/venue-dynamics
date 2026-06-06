"use client";

import { Button } from "@venue/ui";
import Link from "next/link";
import { useState } from "react";

import type { NavLink } from "../content";

// The landing's only client component: a disclosure toggle for the nav on small
// screens. Keeps aria-expanded in sync so the behavior is testable + accessible.
export function MobileNav({ links, menuLabel }: { links: NavLink[]; menuLabel: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-expanded={open}
        aria-controls="apg-mobile-menu"
        aria-label={menuLabel}
        onClick={() => setOpen((v) => !v)}
        className="rounded-[var(--apg-radius-md)] border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          {open ? (
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M4 7h16M4 12h16M4 17h16"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </svg>
      </Button>

      {open ? (
        <ul
          id="apg-mobile-menu"
          className="absolute top-full right-0 left-0 mt-2 flex flex-col gap-1 border-t border-white/10 bg-[var(--apg-ink)] px-6 py-4"
        >
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={() => setOpen(false)}
                className="block py-2 text-sm text-[var(--apg-slate-200)] hover:text-white"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
