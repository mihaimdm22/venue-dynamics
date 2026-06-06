import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * I7 — Testing & QA harness. ONE command (`pnpm test` / `pnpm coverage`) runs every project.
 *
 * Two environments, one workspace (Vitest 4 `test.projects` — supersedes the removed
 * `vitest.workspace.ts`):
 *   - `node`  : pure logic (packages/core, packages/catalog, packages/ai) + route handlers/lib in
 *               apps/web (`*.test.ts`). `Request`/`Response` come from Node's globals.
 *   - `jsdom` : React components + pages (packages/ui, apps/web `*.test.tsx`) via @testing-library,
 *               with jest-dom matchers + isolation cleanup (`test/setup-dom.ts`) and the
 *               `next/image`/`next/link` mocks the marketing tests need (`apps/web/vitest.setup.ts`).
 *
 * The coverage gate lives here at the root so the number is honest and merged across projects.
 * See TESTING.md for the threshold policy + every documented exclusion.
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
          setupFiles: ["./test/setup-dom.ts", "./apps/web/vitest.setup.ts"],
          include: ["packages/ui/**/*.test.{ts,tsx}", "apps/web/**/*.test.tsx"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "text-summary", "html", "lcov"],
      reportsDirectory: "./coverage",
      // HONEST `include`: every source file exercised by a real test (TESTING.md §Growth — the gate
      // is additive, never a place to hide untested code). Route-group dirs like `(marketing)` are
      // literal parens that a glob treats as a group and never matches, so app pages are matched by
      // name via `**/page.tsx` rather than per-path.
      include: [
        "packages/core/src/engine.ts",
        "packages/core/src/money.ts",
        "packages/catalog/src/index.ts",
        "packages/ai/src/concierge.ts",
        "packages/ai/src/tools.ts",
        "packages/ai/src/prompts.ts",
        "packages/ai/src/provider.ts",
        "packages/ai/src/rag.ts",
        "packages/ui/src/class-plan-summary.tsx",
        "packages/ui/src/cn.ts",
        "apps/web/src/lib/store.ts",
        "apps/web/src/lib/cart-stream.ts",
        "apps/web/src/lib/security/headers.ts",
        "apps/web/src/lib/security/rate-limit.ts",
        "apps/web/src/app/api/chat/route.ts",
        "apps/web/src/components/concierge-client.tsx",
        "apps/web/src/components/shell/app-shell.tsx",
        "apps/web/src/components/nav/app-nav.tsx",
        "apps/web/src/components/nav/nav-links.tsx",
        "apps/web/src/components/nav/locale-toggle.tsx",
        "apps/web/src/app/**/page.tsx",
      ],
      // Documented exclusions (see TESTING.md §Exclusions — NOT a coverage cheat):
      //  - barrels (export-only) carry no behavior;        - generated drizzle SQL/meta;
      //  - RSC layout + framework glue (covered by e2e);   - db needs ephemeral Postgres (gated);
      //  - I6-owned env/middleware/logger;                 - scraper is off the demo path.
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
