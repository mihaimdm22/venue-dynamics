import type { Locale } from "../content";
import { marketingContent } from "../content";
import { Section } from "./section";

export function About({ locale = "en" as Locale }: { locale?: Locale }) {
  const { about } = marketingContent[locale];
  return (
    <Section
      id={about.id}
      eyebrow={about.eyebrow}
      heading={about.heading}
      lede={about.lede}
      tone="light"
    >
      <figure className="mt-10 rounded-[var(--apg-radius-xl)] border border-[var(--apg-slate-200)] bg-[var(--apg-paper)] p-8 sm:p-10">
        <blockquote className="apg-display text-2xl leading-snug text-[var(--apg-ink)] sm:text-3xl">
          “{about.principle}”
        </blockquote>
        <figcaption className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--apg-slate-500)]">
          {about.principleNote}
        </figcaption>
      </figure>

      <ul className="mt-12 grid gap-8 sm:grid-cols-3">
        {about.points.map((point) => (
          <li key={point.title}>
            <h3 className="text-lg font-semibold text-[var(--apg-ink)]">{point.title}</h3>
            <p className="mt-2 text-[var(--apg-slate-500)]">{point.body}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
