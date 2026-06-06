import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Foundational test wiring (TODOS Tier 1): two projects so `pnpm test` runs the
// pure-node engine tests AND the jsdom component tests in one pass.
//   - node: packages/** (pricing engine, etc.)
//   - web:  apps/web/** React components in jsdom (Testing Library)
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["packages/**/*.test.{ts,tsx}"],
          environment: "node",
        },
      },
      {
        plugins: [react()],
        test: {
          name: "web",
          include: ["apps/web/**/*.test.{ts,tsx}"],
          environment: "jsdom",
          globals: true,
          setupFiles: ["./apps/web/vitest.setup.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "text-summary"],
      // Scope coverage to the lane I5 marketing module (escaped route-group parens).
      include: ["apps/web/src/app/\\(marketing\\)/**/*.{ts,tsx}"],
      exclude: ["**/*.test.{ts,tsx}", "**/layout.tsx", "**/fonts.ts"],
    },
  },
});
