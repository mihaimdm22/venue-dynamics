import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

test("renders all card sub-components with content", () => {
  render(
    <Card>
      <CardHeader>
        <CardTitle>Plan</CardTitle>
        <CardDescription>Your class plan</CardDescription>
      </CardHeader>
      <CardContent>Body</CardContent>
      <CardFooter>Footer</CardFooter>
    </Card>,
  );
  for (const t of ["Plan", "Your class plan", "Body", "Footer"]) {
    expect(screen.getByText(t)).toBeInTheDocument();
  }
});
