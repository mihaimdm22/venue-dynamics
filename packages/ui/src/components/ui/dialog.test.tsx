import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Dialog, DialogContent, DialogTitle } from "./dialog";

test("renders children when open=true", () => {
  render(
    <Dialog open>
      <DialogContent>
        <DialogTitle>Hello</DialogTitle>
        <p>Body copy</p>
      </DialogContent>
    </Dialog>,
  );
  expect(screen.getByText("Body copy")).toBeInTheDocument();
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});

test("does not render content when open=false", () => {
  render(
    <Dialog open={false}>
      <DialogContent>
        <DialogTitle>Hidden</DialogTitle>
        <p>Should not show</p>
      </DialogContent>
    </Dialog>,
  );
  expect(screen.queryByText("Should not show")).not.toBeInTheDocument();
});
