/** Route-level suspense fallback — shown while a segment streams in. */
export default function Loading() {
  return (
    <main
      role="status"
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center"
    >
      <div
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-black"
      />
      <p className="text-sm text-gray-500">Loading your plan…</p>
    </main>
  );
}
