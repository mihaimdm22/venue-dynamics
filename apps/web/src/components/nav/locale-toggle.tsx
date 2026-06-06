"use client";

import type { Locale } from "@venue/contracts";
import { Button, cn } from "@venue/ui";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

const LOCALES: { code: Locale; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ro", label: "RO" },
];

export function LocaleToggle({ currentLocale }: { currentLocale: Locale }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function setLocale(code: Locale) {
    if (code === currentLocale) return;
    document.cookie = `locale=${code}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <div
      className="inline-flex items-center rounded-md border border-white/15 p-0.5"
      role="group"
      aria-label="Language"
    >
      {LOCALES.map(({ code, label }) => {
        const active = code === currentLocale;
        return (
          <Button
            key={code}
            type="button"
            variant="ghost"
            onClick={() => setLocale(code)}
            disabled={isPending}
            aria-pressed={active}
            className={cn(
              "h-auto rounded px-2 py-1 text-xs font-medium",
              // Violet-600 (#4C3CD0) so white text passes WCAG-AA on the dark nav (7.33:1).
              active
                ? "bg-violet-600 text-white hover:bg-violet-600 hover:text-white"
                : "text-white/70 hover:bg-transparent hover:text-white",
            )}
          >
            {label}
          </Button>
        );
      })}
    </div>
  );
}
