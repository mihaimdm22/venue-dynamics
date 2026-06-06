import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * Testing & QA harness. ONE command (`pnpm test` / `pnpm coverage`) runs every project; `pnpm
 * verify` (and CI) run `pnpm coverage`, so the gate below is actually enforced.
 *
 * Three projects, one workspace (Vitest 4 `test.projects`):
 *   - `node`  : pure logic (packages/core, catalog, ai) + route handlers/lib in apps/web (`*.test.ts`).
 *   - `jsdom` : React components + pages (packages/ui, apps/web `*.test.tsx`) via @testing-library,
 *               with jest-dom + isolation cleanup (`test/setup-dom.ts`) and the `next/image`/`next/link`
 *               mocks the marketing tests need (`apps/web/vitest.setup.ts`).
 *   - `db`    : packages/db against ephemeral in-process PGlite + pgvector (real Postgres semantics,
 *               no network). Longer timeout for the WASM cold-start + first migrate.
 *
 * The coverage gate lives here so the number is honest and merged across projects. `include` is
 * `src/**` per package (NOT an allowlist) so untested code can't hide; only true framework glue and
 * connection-bound CLI wrappers are excluded, each with a written reason. See TESTING.md.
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
            "test/**/*.test.ts", // repo-level guards (deploy config, etc.) — not coverage-counted (test/** excluded)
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
      {
        test: {
          name: "db",
          environment: "node",
          include: ["packages/db/**/*.test.ts"],
          testTimeout: 30_000, // PGlite cold-start (WASM init) + migrate on first hit
          hookTimeout: 30_000,
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "text-summary", "html", "lcov"],
      reportsDirectory: "./coverage",
      // HONEST `include`: every source file per package (NOT an allowlist) so untested code shows up.
      include: [
        "packages/core/src/**/*.ts",
        "packages/catalog/src/**/*.ts",
        "packages/ai/src/**/*.ts",
        "packages/db/src/**/*.ts",
        "packages/ui/src/**/*.{ts,tsx}",
        "apps/web/src/**/*.{ts,tsx}",
      ],
      // Exclusions (TESTING.md §Exclusions — each carries NO unit-testable behavior):
      exclude: [
        "**/index.ts", // barrels: re-export only
        "**/*.config.*",
        "**/*.test.*",
        "**/*.d.ts",
        "test/**",
        "e2e/**",
        "evals/**",
        "scripts/**",
        "packages/contracts/**", // frozen type/const vocabulary
        "packages/core/src/types.ts", // type-only
        "apps/scraper/**", // ingestion stubs, off the demo path
        // db: thin CLI wrappers need a real Neon connection (their logic is unit-tested elsewhere);
        // testing.ts is test-support; schema.ts is declarative Drizzle table defs (the FK
        // `references(() => …)` closures are framework glue) validated by schema/seeder/reads tests.
        "packages/db/src/migrate.ts",
        "packages/db/src/seed.ts",
        "packages/db/src/local.ts",
        "packages/db/src/reset.ts",
        "packages/db/src/schema.ts",
        "packages/db/src/testing.ts",
        // Next RSC/framework glue — exercised by the production build + e2e, no unit-testable branch:
        "apps/web/src/app/**/layout.tsx",
        "apps/web/src/app/**/fonts.ts",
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
        "packages/db/**": { ...COVERAGE_THRESHOLDS },
        "packages/ui/**": { ...COVERAGE_THRESHOLDS },
        "apps/web/**": { ...COVERAGE_THRESHOLDS },
      },
    },
  },
});
