// jsdom test setup for the `ui` + `web` Vitest projects.
// - registers jest-dom matchers (toBeInTheDocument, toHaveTextContent, ...)
// - unmounts React trees + clears the DOM after every test so cases stay isolated.
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});
