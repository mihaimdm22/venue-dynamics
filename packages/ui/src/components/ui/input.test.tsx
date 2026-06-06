import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import { Input } from "./input";

test("accepts typing and reflects the value", async () => {
  render(<Input aria-label="name" />);
  const input = screen.getByLabelText("name");
  await userEvent.type(input, "Mamaia");
  expect(input).toHaveValue("Mamaia");
});

test("is disabled when disabled prop set", () => {
  render(<Input aria-label="x" disabled />);
  expect(screen.getByLabelText("x")).toBeDisabled();
});
