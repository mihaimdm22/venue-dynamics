import { ConciergeClient } from "@/components/concierge-client";

export default function ConciergePage() {
  return (
    <main>
      {/* Apogee hero strip */}
      <section className="apg-cosmos relative overflow-hidden px-6 pt-12 pb-16">
        <div className="apg-apex" aria-hidden="true" />
        <div className="apg-rise relative mx-auto max-w-5xl">
          <p className="text-xs font-semibold tracking-[0.18em] text-[var(--apg-gold)] uppercase">
            Star Global Academic
          </p>
          <h1 className="apg-display mt-3 text-4xl text-white sm:text-5xl">
            Graduation <span className="apg-glow-text">Concierge</span>
          </h1>
          <p className="mt-3 max-w-2xl text-[var(--apg-slate-200)]">
            Tell me your level, headcount and budget — I&apos;ll build the whole package. Keep Calm
            &amp; Graduate Like a Star.
          </p>
        </div>
      </section>

      <div className="mx-auto -mt-8 max-w-5xl px-6 pb-16">
        <ConciergeClient />
      </div>
    </main>
  );
}
