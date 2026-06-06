import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import { Skeleton } from "./skeleton";

test("is decorative (aria-hidden) and animated", () => {
  const { container } = render(<Skeleton className="h-4 w-20" />);
  const el = container.firstChild as HTMLElement;
  expect(el).toHaveAttribute("aria-hidden", "true");
  expect(el.className).toContain("animate-pulse");
});
