import Image from "next/image";

import type { Locale } from "../content";
import { marketingContent } from "../content";
import { Section } from "./section";
import { StatGrid } from "./stat";

export function Story({ locale = "en" as Locale }: { locale?: Locale }) {
  const { story } = marketingContent[locale];
  return (
    <Section id={story.id} eyebrow={story.eyebrow} heading={story.heading} tone="muted">
      <p className="apg-display mt-4 text-xl text-[var(--apg-violet)] sm:text-2xl">
        “{story.motto}”
      </p>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-5">
          {story.body.map((para, i) => (
            <p key={i} className="text-lg leading-relaxed text-[var(--apg-slate-700)]">
              {para}
            </p>
          ))}
        </div>
        <Image
          src="/marketing/apogee-cover.png"
          alt={story.imageAlt}
          width={1500}
          height={500}
          className="h-auto w-full rounded-[var(--apg-radius-xl)] shadow-[var(--apg-shadow-lg)]"
          sizes="(max-width: 1024px) 100vw, 45vw"
        />
      </div>

      <div className="mt-14 border-t border-[var(--apg-slate-200)] pt-10">
        <StatGrid stats={story.stats} tone="light" />
      </div>
    </Section>
  );
}
