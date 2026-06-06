import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import { Button, buttonVariants } from "./button";

test("renders the destructive variant class", () => {
  render(<Button variant="destructive">Delete</Button>);
  expect(screen.getByRole("button", { name: "Delete" }).className).toContain("bg-destructive");
});

test("is disabled when the disabled prop is passed and ignores clicks", async () => {
  const onClick = vi.fn();
  render(
    <Button disabled onClick={onClick}>
      Nope
    </Button>,
  );
  const btn = screen.getByRole("button", { name: "Nope" });
  expect(btn).toBeDisabled();
  await userEvent.click(btn);
  expect(onClick).not.toHaveBeenCalled();
});

test("calls onClick when enabled", async () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Go</Button>);
  await userEvent.click(screen.getByRole("button", { name: "Go" }));
  expect(onClick).toHaveBeenCalledTimes(1);
});

test("buttonVariants exposes size + variant classes", () => {
  expect(buttonVariants({ variant: "outline", size: "sm" })).toContain("border");
});

test("asChild renders the child element (Slot) with button classes", () => {
  render(
    <Button asChild>
      <a href="/x">Link button</a>
    </Button>,
  );
  const link = screen.getByRole("link", { name: "Link button" });
  expect(link.className).toContain("bg-primary");
});
