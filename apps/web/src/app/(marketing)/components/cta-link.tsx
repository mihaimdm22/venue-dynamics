import { Button } from "@venue/ui";
import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

// Apogee brand CTA = a shadcn Button rendered AS the Next <Link> (asChild keeps the <a> semantics
// the navbar + e2e rely on), layered with the brand pill, apex-lift, and palette.
//   primary   = Violet, white text (WCAG AA)   secondary = Gold apex accent, ink text
//   ghost     = outline that adapts to its surface (border/text = currentColor)
const brand: Record<Variant, string> = {
  primary:
    "bg-[var(--apg-violet)] text-white shadow-[var(--apg-shadow-md)] hover:bg-[var(--apg-violet-strong)] hover:text-white",
  secondary:
    "bg-[var(--apg-gold)] text-[var(--apg-ink)] shadow-[var(--apg-shadow-md)] hover:bg-[var(--apg-gold)] hover:text-[var(--apg-ink)]",
  ghost: "border border-current bg-transparent text-current hover:bg-white/10 hover:text-current",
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
    <Button
      asChild
      variant="ghost"
      size="lg"
      className={`h-auto rounded-[var(--apg-radius-full)] px-6 py-3 font-semibold transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-[var(--apg-violet-soft)] ${brand[variant]}`}
    >
      <Link href={href}>{children}</Link>
    </Button>
  );
}
