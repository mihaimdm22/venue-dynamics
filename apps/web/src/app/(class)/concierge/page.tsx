import { ConciergeClient } from "@/components/concierge-client";

export default function ConciergePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Graduation Concierge</h1>
          <p className="text-sm text-zinc-500">
            Star Global Academic · Keep Calm &amp; Graduate Like a Star
          </p>
        </div>
      </header>
      <ConciergeClient />
    </main>
  );
}
