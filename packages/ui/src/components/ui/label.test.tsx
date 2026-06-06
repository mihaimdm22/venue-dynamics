import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Label } from "./label";

test("associates with a control via htmlFor", () => {
  render(
    <>
      <Label htmlFor="email">Email</Label>
      <input id="email" />
    </>,
  );
  expect(screen.getByText("Email")).toHaveAttribute("for", "email");
});
