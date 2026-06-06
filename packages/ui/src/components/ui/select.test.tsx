import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

test("renders the trigger with placeholder", () => {
  render(
    <Select>
      <SelectTrigger aria-label="tier">
        <SelectValue placeholder="Choose tier" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="base">Base</SelectItem>
        <SelectItem value="vip">VIP</SelectItem>
      </SelectContent>
    </Select>,
  );
  expect(screen.getByLabelText("tier")).toBeInTheDocument();
  expect(screen.getByText("Choose tier")).toBeInTheDocument();
});

test("renders the selected value when controlled", () => {
  render(
    <Select value="vip" onValueChange={() => {}}>
      <SelectTrigger aria-label="tier">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="base">Base</SelectItem>
        <SelectItem value="vip">VIP</SelectItem>
      </SelectContent>
    </Select>,
  );
  expect(screen.getByLabelText("tier")).toHaveTextContent("VIP");
});
