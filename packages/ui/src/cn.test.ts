import { describe, expect, it } from "vitest";

import { cn } from "./cn";

describe("cn", () => {
  it("joins truthy class values and drops falsy ones", () => {
    expect(cn("a", false, undefined, "b", null, "c")).toBe("a b c");
  });

  it("merges conflicting tailwind utilities, last one wins (twMerge)", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-sm text-zinc-500", "text-zinc-900")).toBe("text-sm text-zinc-900");
  });

  it("supports conditional object + array syntax (clsx)", () => {
    expect(cn(["a", { b: true, c: false }])).toBe("a b");
  });
});
