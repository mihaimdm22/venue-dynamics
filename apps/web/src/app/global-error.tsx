"use client";

import { useEffect } from "react";

/**
 * Root error boundary — replaces the root layout when it throws, so it MUST
 * render its own <html>/<body>. Only activates in a production build
 * (`next build && next start`), not the `next dev` overlay.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
          <h1 className="text-2xl font-semibold">Graduation Concierge is temporarily down</h1>
          <p className="max-w-md text-sm text-gray-500">
            A critical error occurred. Please reload the page.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
          >
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
