import Link from "next/link";

export default function Landing() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-sm font-medium uppercase tracking-widest text-zinc-500">
        Star Global Academic
      </p>
      <h1 className="text-4xl font-bold">Keep Calm &amp; Graduate Like a Star</h1>
      <p className="max-w-xl text-zinc-600">
        The conversational booking concierge for academic celebrations. Build your whole
        promotion&apos;s package by chatting — every price traceable to the catalog.
      </p>
      <div className="flex gap-3">
        <Link href="/concierge" className="rounded-lg bg-zinc-900 px-5 py-3 text-white">
          Start planning
        </Link>
        <Link href="/admin" className="rounded-lg border border-zinc-300 px-5 py-3">
          Star Global admin
        </Link>
      </div>
    </main>
  );
}
