import { Badge, Card } from "@venue/ui";

import type { Locale } from "../content";
import { marketingContent } from "../content";
import { Section } from "./section";

export function Everything({ locale = "en" as Locale }: { locale?: Locale }) {
  const { everything } = marketingContent[locale];
  return (
    <Section
      id={everything.id}
      eyebrow={everything.eyebrow}
      heading={everything.heading}
      lede={everything.lede}
      tone="dark"
    >
      {/* Two personas */}
      <h3 className="mt-14 text-sm font-semibold tracking-[0.14em] text-[var(--apg-gold)] uppercase">
        {everything.personasHeading}
      </h3>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {everything.personas.map((persona) => (
          <Card
            key={persona.tag}
            className="rounded-[var(--apg-radius-xl)] border-white/10 bg-white/5 p-7 shadow-none"
          >
            <Badge className="bg-[var(--apg-violet)] px-3 py-1 font-semibold text-white">
              {persona.tag}
            </Badge>
            <h4 className="mt-4 text-xl font-semibold text-white">{persona.title}</h4>
            <p className="mt-2 text-[var(--apg-slate-200)]">{persona.body}</p>
          </Card>
        ))}
      </div>

      {/* The engine */}
      <Card className="mt-10 rounded-[var(--apg-radius-xl)] border-[var(--apg-gold)]/40 bg-white/5 p-7 shadow-none">
        <h4 className="text-xl font-semibold text-[var(--apg-gold)]">{everything.engine.title}</h4>
        <p className="mt-2 max-w-3xl text-[var(--apg-slate-200)]">{everything.engine.body}</p>
      </Card>

      {/* Wow features */}
      <h3 className="mt-14 text-sm font-semibold tracking-[0.14em] text-[var(--apg-gold)] uppercase">
        {everything.wowHeading}
      </h3>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2">
        {everything.wow.map((feature) => (
          <li key={feature.title}>
            <Card className="h-full rounded-[var(--apg-radius-lg)] border-white/10 bg-white/5 p-6 shadow-none">
              <h4 className="text-lg font-semibold text-white">{feature.title}</h4>
              <p className="mt-2 text-[var(--apg-slate-200)]">{feature.body}</p>
            </Card>
          </li>
        ))}
      </ul>

      {/* Whitelabel vision */}
      <Card className="mt-10 rounded-[var(--apg-radius-xl)] border-transparent bg-[var(--apg-grad-aurora)] p-7 text-white shadow-none">
        <h4 className="text-xl font-semibold">{everything.whitelabel.title}</h4>
        <p className="mt-2 max-w-3xl">{everything.whitelabel.body}</p>
      </Card>
    </Section>
  );
}
