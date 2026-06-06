import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

const base =
  "inline-flex items-center justify-center gap-2 rounded-[var(--apg-radius-full)] px-6 py-3 text-sm font-semibold transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--apg-violet-soft)] focus-visible:ring-offset-2";

const variants: Record<Variant, string> = {
  // White text on Violet — meets WCAG AA.
  primary:
    "bg-[var(--apg-violet)] text-white shadow-[var(--apg-shadow-md)] hover:bg-[var(--apg-violet-strong)]",
  // Ink text on Gold — the single apex accent.
  secondary: "bg-[var(--apg-gold)] text-[var(--apg-ink)] shadow-[var(--apg-shadow-md)]",
  // Outline on dark or light.
  ghost: "border border-current text-current hover:bg-white/10",
};

export function CtaLink({
  href,
  variant = "primary",
  children,
}: {
  href: string;
  variant?: Variant;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${base} ${variants[variant]}`}>
      {children}
    </Link>
  );
}
