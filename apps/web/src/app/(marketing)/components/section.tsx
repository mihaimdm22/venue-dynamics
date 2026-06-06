import type { ReactNode } from "react";

// Accessible section wrapper: <section aria-labelledby> bound to its heading id,
// with an eyebrow + display heading. Used by every named landing section so the
// page exposes a clean landmark + heading structure.
export function Section({
  id,
  eyebrow,
  heading,
  lede,
  tone = "light",
  children,
  className = "",
}: {
  id: string;
  eyebrow: string;
  heading: string;
  lede?: string;
  tone?: "light" | "dark" | "muted";
  children?: ReactNode;
  className?: string;
}) {
  const headingId = `${id}-heading`;
  const toneClass =
    tone === "dark"
      ? "apg-cosmos"
      : tone === "muted"
        ? "bg-[var(--apg-paper)] text-[var(--apg-ink)]"
        : "bg-white text-[var(--apg-ink)]";
  const eyebrowColor = tone === "dark" ? "text-[var(--apg-gold)]" : "text-[var(--apg-violet)]";
  const ledeColor = tone === "dark" ? "text-[var(--apg-slate-200)]" : "text-[var(--apg-slate-500)]";

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`scroll-mt-24 px-6 py-20 sm:py-24 ${toneClass} ${className}`}
    >
      <div className="mx-auto max-w-[1100px]">
        <p className={`text-xs font-semibold tracking-[0.14em] uppercase ${eyebrowColor}`}>
          {eyebrow}
        </p>
        <h2 id={headingId} className="apg-display mt-3 max-w-3xl text-3xl sm:text-4xl">
          {heading}
        </h2>
        {lede ? (
          <p className={`mt-5 max-w-2xl text-lg leading-relaxed ${ledeColor}`}>{lede}</p>
        ) : null}
        {children}
      </div>
    </section>
  );
}
