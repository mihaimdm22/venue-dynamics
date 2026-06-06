import { ApogeeWordmark } from "@/components/brand/apogee-mark";

/** Compact app-wide footer in the Apogee cosmos style (concierge + admin route groups). */
export function AppFooter() {
  return (
    <footer className="apg-cosmos border-t border-white/10 px-6 py-10">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-white">
          <ApogeeWordmark brand="Apogee" />
        </div>
        <p className="text-sm text-[var(--apg-slate-300)]">
          Keep Calm &amp; Graduate Like a Star · Star Global Academic
        </p>
      </div>
    </footer>
  );
}
