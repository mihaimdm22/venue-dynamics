"use client";

import { useState } from "react";

/** Client-only copy-to-clipboard affordance for the shareable plan URL. */
export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2_000);
    } catch {
      // Clipboard blocked (insecure context / denied permission) — leave the URL visible to copy by hand.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className="rounded-[var(--apg-radius-full)] border border-[var(--apg-slate-300)] px-4 py-1.5 text-sm font-medium text-[var(--apg-slate-700)] transition hover:border-[var(--apg-violet-soft)] hover:bg-[var(--apg-slate-100)]"
    >
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}
