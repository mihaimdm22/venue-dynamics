import { Badge, Card } from "@venue/ui";

import type { Locale } from "../content";
import { marketingContent } from "../content";
import { Section } from "./section";
import { StatGrid } from "./stat";

export function Market({ locale = "en" as Locale }: { locale?: Locale }) {
  const { market } = marketingContent[locale];
  return (
    <Section
      id={market.id}
      eyebrow={market.eyebrow}
      heading={market.heading}
      lede={market.lede}
      tone="light"
    >
      <Card className="mt-12 rounded-[var(--apg-radius-xl)] border-[var(--apg-slate-200)] bg-[var(--apg-paper)] p-8 shadow-none sm:p-10">
        <p className="text-xs font-semibold tracking-[0.14em] text-[var(--apg-violet)] uppercase">
          Proof of demand
        </p>
        <div className="mt-6">
          <StatGrid stats={market.proof} tone="light" />
        </div>
      </Card>

      <div className="mt-12">
        <h3 className="text-xl font-semibold text-[var(--apg-ink)]">{market.horizonHeading}</h3>
        <ul className="mt-5 flex flex-wrap gap-3">
          {market.horizon.map((item) => (
            <li key={item}>
              <Badge
                variant="outline"
                className="border-[var(--apg-violet)] px-4 py-2 text-sm font-medium text-[var(--apg-violet)]"
              >
                {item}
              </Badge>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[var(--apg-slate-500)]">
          {market.note}
        </p>
      </div>
    </Section>
  );
}
