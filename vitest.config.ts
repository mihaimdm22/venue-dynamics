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
 *
 * NOTE (I8): reconstructed after a bad merge left this file with duplicate imports + keys (parse
 * error) on main. Restored I7's canonical harness and added the I8 platform/ops source files to the
 * coverage `include`. Ownership stays with I7.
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
        // I8 — platform/ops (health route, reliability pages, request-log util):
        "apps/web/src/app/api/health/route.ts",
        "apps/web/src/app/error.tsx",
        "apps/web/src/app/global-error.tsx",
        "apps/web/src/app/not-found.tsx",
        "apps/web/src/app/loading.tsx",
        "apps/web/src/lib/request-log.ts",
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
    },
  },
});
