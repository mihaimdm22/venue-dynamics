import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

test("shows the active panel and switches on click", async () => {
  render(
    <Tabs defaultValue="a">
      <TabsList>
        <TabsTrigger value="a">A</TabsTrigger>
        <TabsTrigger value="b">B</TabsTrigger>
      </TabsList>
      <TabsContent value="a">Panel A</TabsContent>
      <TabsContent value="b">Panel B</TabsContent>
    </Tabs>,
  );
  expect(screen.getByText("Panel A")).toBeInTheDocument();
  expect(screen.queryByText("Panel B")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("tab", { name: "B" }));
  expect(screen.getByText("Panel B")).toBeInTheDocument();
});
