import "@testing-library/jest-dom/vitest";

import type { ReactNode } from "react";
import { createElement } from "react";
import { vi } from "vitest";

// next/image needs the Next image loader at runtime; in jsdom we render a plain
// <img> so component behavior (alt text, src, links) stays testable.
vi.mock("next/image", () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => {
    const { src, alt, fill, priority, quality, placeholder, blurDataURL, sizes, loader, ...rest } =
      props;
    const resolvedSrc = typeof src === "string" ? src : ((src as { src?: string })?.src ?? "");
    return createElement("img", { src: resolvedSrc, alt, ...rest });
  },
}));

// next/link renders an <a>; keep it lightweight and router-free in tests.
vi.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) =>
    createElement("a", { href, ...rest }, children),
}));
