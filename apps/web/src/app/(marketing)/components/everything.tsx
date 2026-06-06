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
          <article
            key={persona.tag}
            className="rounded-[var(--apg-radius-xl)] border border-white/10 bg-white/5 p-7"
          >
            <span className="inline-block rounded-[var(--apg-radius-full)] bg-[var(--apg-violet)] px-3 py-1 text-xs font-semibold text-white">
              {persona.tag}
            </span>
            <h4 className="mt-4 text-xl font-semibold text-white">{persona.title}</h4>
            <p className="mt-2 text-[var(--apg-slate-200)]">{persona.body}</p>
          </article>
        ))}
      </div>

      {/* The engine */}
      <article className="mt-10 rounded-[var(--apg-radius-xl)] border border-[var(--apg-gold)]/40 bg-white/5 p-7">
        <h4 className="text-xl font-semibold text-[var(--apg-gold)]">{everything.engine.title}</h4>
        <p className="mt-2 max-w-3xl text-[var(--apg-slate-200)]">{everything.engine.body}</p>
      </article>

      {/* Wow features */}
      <h3 className="mt-14 text-sm font-semibold tracking-[0.14em] text-[var(--apg-gold)] uppercase">
        {everything.wowHeading}
      </h3>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2">
        {everything.wow.map((feature) => (
          <li
            key={feature.title}
            className="rounded-[var(--apg-radius-lg)] border border-white/10 bg-white/5 p-6"
          >
            <h4 className="text-lg font-semibold text-white">{feature.title}</h4>
            <p className="mt-2 text-[var(--apg-slate-200)]">{feature.body}</p>
          </li>
        ))}
      </ul>

      {/* Whitelabel vision */}
      <article className="mt-10 rounded-[var(--apg-radius-xl)] bg-[var(--apg-grad-aurora)] p-7 text-white">
        <h4 className="text-xl font-semibold">{everything.whitelabel.title}</h4>
        <p className="mt-2 max-w-3xl">{everything.whitelabel.body}</p>
      </article>
    </Section>
  );
}
