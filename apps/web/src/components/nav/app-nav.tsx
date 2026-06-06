"use client";

import type { Locale } from "@venue/contracts";
import { Button, Sheet, SheetContent, SheetTitle, SheetTrigger } from "@venue/ui";
import { Menu } from "lucide-react";
import { useState } from "react";

import { BrandMark } from "./brand-mark";
import { LocaleToggle } from "./locale-toggle";
import { NavLinks } from "./nav-links";

export function AppNav({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  return (
    // `dark` scopes the Apogee dark tokens to the nav subtree → dark Ink chrome over a light body.
    <header
      id="app-nav"
      className="dark border-border bg-background/80 text-foreground sticky top-0 z-40 border-b backdrop-blur"
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandMark />
          <div className="hidden md:block">
            <NavLinks />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <LocaleToggle currentLocale={locale} />

          {/* Mobile menu */}
          <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              {/* `dark` so the portaled sheet (rendered in the light body) is dark like the nav. */}
              <SheetContent side="right" className="dark bg-background text-foreground">
                <SheetTitle>Menu</SheetTitle>
                <div className="mt-6">
                  <NavLinks orientation="vertical" onNavigate={() => setOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>
    </header>
  );
}
