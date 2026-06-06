import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// I3 seeds this shared harness so component tests run under `pnpm test`. I7 owns
// the canonical config + coverage gate and reconciles at integration — but MUST
// preserve the `jsdom` project (globs + plugin + setup) or I3 component tests stop
// running. See .context/contract-changes.md.
export default defineConfig({
  test: {
    projects: [
      {
        // Pure logic packages — fast, no DOM.
        test: {
          name: "node",
          environment: "node",
          include: [
            "packages/core/**/*.test.ts",
            "packages/catalog/**/*.test.ts",
            "packages/db/**/*.test.ts",
            "packages/ai/**/*.test.ts",
            "packages/contracts/**/*.test.ts",
          ],
        },
      },
      {
        // Components — jsdom + React.
        plugins: [react()],
        // Mirror apps/web tsconfig `@/*` → apps/web/src (Vitest doesn't read tsconfig paths).
        resolve: {
          alias: { "@": fileURLToPath(new URL("./apps/web/src", import.meta.url)) },
        },
        test: {
          name: "jsdom",
          environment: "jsdom",
          globals: true,
          setupFiles: ["./vitest.setup.ts"],
          include: ["packages/ui/**/*.test.{ts,tsx}", "apps/web/**/*.test.{ts,tsx}"],
        },
      },
    ],
  },
});
