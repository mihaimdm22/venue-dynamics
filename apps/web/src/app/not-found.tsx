import Link from "next/link";

/** 404 surface — friendly fallback instead of a white screen. */
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-sm font-medium tracking-widest text-gray-400">404</p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="max-w-md text-sm text-gray-500">
        We couldn&apos;t find that page. Let&apos;s get you back on track.
      </p>
      <Link href="/" className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white">
        Back home
      </Link>
    </main>
  );
}
