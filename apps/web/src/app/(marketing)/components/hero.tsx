import { CtaLink } from "@/components/brand/cta-link";

import type { Locale } from "../content";
import { marketingContent, routes } from "../content";

export function Hero({ locale = "en" as Locale }: { locale?: Locale }) {
  const { hero } = marketingContent[locale];
  return (
    <section
      aria-labelledby="hero-heading"
      className="apg-cosmos relative overflow-hidden px-6 pt-20 pb-24 sm:pt-28"
    >
      <div className="apg-apex" aria-hidden="true" />
      <div className="apg-rise relative mx-auto max-w-[1100px] text-center">
        <p className="text-xs font-semibold tracking-[0.18em] text-[var(--apg-gold)] uppercase">
          {hero.eyebrow}
        </p>
        <h1
          id="hero-heading"
          className="apg-display mx-auto mt-6 max-w-4xl text-5xl text-white sm:text-7xl"
        >
          {hero.title} <span className="apg-glow-text">{hero.titleAccent}</span>
        </h1>
        <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-[var(--apg-slate-200)]">
          {hero.subtitle}
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <CtaLink href={routes.concierge} variant="primary">
            {hero.ctaPrimary}
          </CtaLink>
          <CtaLink href={routes.admin} variant="secondary">
            {hero.ctaSecondary}
          </CtaLink>
          <CtaLink href={routes.sampleOrder} variant="ghost">
            {hero.ctaTertiary}
          </CtaLink>
        </div>
      </div>
    </section>
  );
}
