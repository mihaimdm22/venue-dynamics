import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "./sheet";

test("renders content + description for side=left when open", () => {
  render(
    <Sheet open>
      <SheetContent side="left">
        <SheetTitle>Menu</SheetTitle>
        <SheetDescription>Navigation</SheetDescription>
      </SheetContent>
    </Sheet>,
  );
  expect(screen.getByRole("dialog").className).toContain("left-0");
  expect(screen.getByText("Navigation")).toBeInTheDocument();
});

test("does not render content when closed", () => {
  render(
    <Sheet open={false}>
      <SheetContent side="left">
        <SheetTitle>Menu</SheetTitle>
      </SheetContent>
    </Sheet>,
  );
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
