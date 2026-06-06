import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    testTimeout: 30_000, // PGlite cold-start (WASM init) + migrate on first hit
    hookTimeout: 30_000,
    coverage: {
      provider: "v8",
      // Explicit list: the core library files. Thin CLI wrappers (seed/migrate/reset/
      // local) need a real Neon connection; their testable logic (assertResettable) is
      // unit-tested in reset.test.ts. testing.ts is test-support.
      include: [
        "src/client.ts",
        "src/reads.ts",
        "src/schema.ts",
        "src/seeder.ts",
        "src/validation.ts",
        "src/vector.ts",
      ],
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 90 },
    },
  },
});
