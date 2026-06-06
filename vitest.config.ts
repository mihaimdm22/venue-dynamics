import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * I7 — Testing & QA harness. ONE command (`pnpm test` / `pnpm coverage`) runs every project.
 *
 * Two environments, one workspace (Vitest 4 `test.projects` — supersedes the old
 * `vitest.workspace.ts` file, which v4 removed):
 *   - `node`  : pure logic (packages/core, packages/catalog, packages/ai) + route handlers/lib in
 *               apps/web (*.test.ts). `Request`/`Response` come from Node 22's globals.
 *   - `jsdom` : React components + pages (packages/ui, apps/web *.test.tsx) via @testing-library.
 *
 * The coverage gate (the headline) lives here at the root so the number is honest and merged across
 * projects. See TESTING.md for the threshold policy + every documented exclusion.
 */

// apps/web uses the `@/*` -> src alias; only apps/web does, so it is safe to set globally.
const webSrc = fileURLToPath(new URL("./apps/web/src", import.meta.url));
const alias = { "@": webSrc };

const COVERAGE_THRESHOLDS = {
  lines: 90,
  functions: 90,
  statements: 90,
  branches: 85,
} as const;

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
        resolve: { alias },
        test: {
          name: "node",
          environment: "node",
          include: [
            "packages/core/**/*.test.ts",
            "packages/catalog/**/*.test.ts",
            "packages/ai/**/*.test.ts",
            "apps/web/**/*.test.ts",
          ],
        test: {
          name: "node",
          include: ["packages/**/*.test.{ts,tsx}"],
          environment: "node",
        },
      },
      {
        plugins: [react()],
        resolve: { alias },
        test: {
          name: "jsdom",
          environment: "jsdom",
          globals: true,
          setupFiles: ["./test/setup-dom.ts"],
          include: ["packages/ui/**/*.test.{ts,tsx}", "apps/web/**/*.test.tsx"],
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
      reporter: ["text", "text-summary", "html", "lcov"],
      reportsDirectory: "./coverage",
      // HONEST `include`: only files exercised by real tests on `main` today. Each feature lane
      // ADDS its own source dir here and writes real tests to clear the gate (TESTING.md §Growth).
      include: [
        "packages/core/src/engine.ts",
        "packages/core/src/money.ts",
        "packages/catalog/src/index.ts",
        "packages/ai/src/tools.ts",
        "packages/ai/src/prompts.ts",
        "packages/ai/src/provider.ts",
        "packages/ai/src/rag.ts",
        "packages/ui/src/class-plan-summary.tsx",
        "packages/ui/src/cn.ts",
        "apps/web/src/lib/store.ts",
        "apps/web/src/app/api/chat/route.ts",
        "apps/web/src/components/concierge-client.tsx",
        "apps/web/src/app/(marketing)/page.tsx",
        "apps/web/src/app/(admin)/admin/page.tsx",
        "apps/web/src/app/(class)/concierge/page.tsx",
        "apps/web/src/app/order/[id]/page.tsx",
      ],
      // Documented exclusions (see TESTING.md §Exclusions — NOT a coverage cheat):
      //  - barrels (export-only) carry no behavior;        - generated drizzle SQL/meta;
      //  - RSC layout + framework glue (covered by e2e);   - db needs ephemeral Postgres (gated);
      //  - I6/I8-owned env/middleware/logger;              - scraper is off the demo path.
      exclude: [
        "**/index.ts",
        "**/*.config.*",
        "**/*.test.*",
        "test/**",
        "e2e/**",
        "evals/**",
        "scripts/**",
        "packages/contracts/**",
        "packages/db/**",
        "apps/scraper/**",
        "apps/web/src/app/layout.tsx",
        "apps/web/src/env.ts",
        "apps/web/src/middleware.ts",
        "apps/web/src/i18n/**",
        "apps/web/src/lib/logger.ts",
        "**/.next/**",
        "**/dist/**",
      ],
      // The gate: per-area thresholds so a weak lane can't hide behind a strong one. Global keys
      // apply to the merged total; the glob groups enforce each area independently.
      thresholds: {
        ...COVERAGE_THRESHOLDS,
        "packages/core/**": { ...COVERAGE_THRESHOLDS },
        "packages/catalog/**": { ...COVERAGE_THRESHOLDS },
        "packages/ai/**": { ...COVERAGE_THRESHOLDS },
        "packages/ui/**": { ...COVERAGE_THRESHOLDS },
        "apps/web/**": { ...COVERAGE_THRESHOLDS },
      },
      reporter: ["text", "text-summary"],
      // Scope coverage to the lane I5 marketing module (escaped route-group parens).
      include: ["apps/web/src/app/\\(marketing\\)/**/*.{ts,tsx}"],
      exclude: ["**/*.test.{ts,tsx}", "**/layout.tsx", "**/fonts.ts"],
    },
  },
});
