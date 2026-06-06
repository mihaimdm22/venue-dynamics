"use client";

import { useEffect } from "react";

/** Route-segment error boundary — keeps the demo from white-screening. */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface to the browser console; server-side logging happens in route handlers.
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="max-w-md text-sm text-gray-500">
        We hit an unexpected error. Your plan is safe — try again.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
      >
        Try again
      </button>
    </main>
  );
}
