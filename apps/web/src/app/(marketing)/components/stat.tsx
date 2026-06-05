import type { Stat as StatData } from "../content";

// A single proof stat: a big mono (JetBrains) tabular number + label. The mono
// face is the brand "trust surface" for any figure (brand-guidelines §7).
export function StatBlock({ stat, tone = "light" }: { stat: StatData; tone?: "light" | "dark" }) {
  const valueColor = tone === "dark" ? "text-[var(--apg-gold)]" : "text-[var(--apg-violet)]";
  const labelColor =
    tone === "dark" ? "text-[var(--apg-slate-200)]" : "text-[var(--apg-slate-500)]";
  return (
    <div>
      <div className={`apg-num text-4xl font-semibold sm:text-5xl ${valueColor}`}>{stat.value}</div>
      <div className={`mt-2 text-sm ${labelColor}`}>{stat.label}</div>
    </div>
  );
}

export function StatGrid({
  stats,
  tone = "light",
}: {
  stats: StatData[];
  tone?: "light" | "dark";
}) {
  return (
    <dl className="grid grid-cols-2 gap-8 sm:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label}>
          <dt className="sr-only">{stat.label}</dt>
          <dd>
            <StatBlock stat={stat} tone={tone} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
