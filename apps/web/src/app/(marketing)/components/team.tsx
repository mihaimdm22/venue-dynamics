import { Card } from "@venue/ui";
import Image from "next/image";

import type { Locale, TeamMember } from "../content";
import { marketingContent } from "../content";
import { Section } from "./section";

export function Avatar({ member }: { member: TeamMember }) {
  // Real photo when supplied; otherwise a decorative gradient placeholder with
  // initials — an obvious, easy-to-fill slot.
  if (member.photo) {
    return (
      <Image
        src={member.photo}
        alt={`${member.name}, ${member.role}`}
        width={96}
        height={96}
        className="h-24 w-24 rounded-[var(--apg-radius-full)] object-cover"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className="apg-num flex h-24 w-24 items-center justify-center rounded-[var(--apg-radius-full)] bg-[var(--apg-grad-cosmos)] text-xl font-semibold text-[var(--apg-gold)]"
    >
      {member.initials}
    </div>
  );
}

export function Team({ locale = "en" as Locale }: { locale?: Locale }) {
  const { team } = marketingContent[locale];
  return (
    <Section
      id={team.id}
      eyebrow={team.eyebrow}
      heading={team.heading}
      lede={team.lede}
      tone="muted"
    >
      <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {team.members.map((member) => (
          <li key={member.role}>
            <Card className="h-full rounded-[var(--apg-radius-xl)] border-[var(--apg-slate-200)] bg-white p-7 text-center">
              <div className="flex justify-center">
                <Avatar member={member} />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[var(--apg-ink)]">{member.name}</h3>
              <p className="mt-1 text-sm font-medium text-[var(--apg-violet)]">{member.role}</p>
              <p className="mt-3 text-sm text-[var(--apg-slate-500)]">{member.focus}</p>
            </Card>
          </li>
        ))}
      </ul>
    </Section>
  );
}
