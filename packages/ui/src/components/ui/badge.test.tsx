import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Badge } from "./badge";

test("renders text and the warning (estimate) variant uses the amber token", () => {
  render(<Badge variant="warning">Estimate</Badge>);
  expect(screen.getByText("Estimate").className).toContain("apg-warning");
});

test("defaults to the primary variant", () => {
  render(<Badge>New</Badge>);
  expect(screen.getByText("New").className).toContain("bg-primary");
});
