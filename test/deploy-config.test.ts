import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Regression guard for the Vercel deploy build command (`vercel.json`).
 *
 * The "venue-dynamics-web" Vercel project sets **Root Directory = apps/web**, so the
 * buildCommand runs with CWD = `apps/web`, NOT the repo root. A bare `pnpm db:migrate`
 * resolves the *root* package.json script, which is unresolvable from `apps/web`: pnpm
 * falls through to `pnpm exec` and dies with
 *   ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL  Command "db:migrate" not found   (exit 254)
 *
 * This broke the production deploy the first time a Neon DATABASE_URL was present (the
 * migrate step is guarded behind `if [ -n "$DATABASE_URL..." ]`, so it was latent until
 * the DB was connected). The fix (PR #16) runs migrate in a CWD-independent way:
 * `pnpm --filter @venue/db migrate` (resolves the package by name from any CWD) — or
 * equivalently `pnpm -w run db:migrate` (the workspace-root script). This test fails if
 * the bare root-script form is reintroduced. See docs/deploy/neon-vercel.md §4.
 */

// Read lazily inside each test so a missing/malformed vercel.json fails as a red test
// (this guard's whole job is to police that file) rather than crashing test collection.
function readBuildCommand(): string {
  const path = fileURLToPath(new URL("../vercel.json", import.meta.url));
  const parsed = JSON.parse(readFileSync(path, "utf8")) as { buildCommand?: string };
  return parsed.buildCommand ?? "";
}

// CWD-independent ways to run the @venue/db `migrate` script (tsx src/migrate.ts). The
// trailing boundary is load-bearing: it stops a *different* script like `migrate:kit`
// (drizzle-kit migrate) from passing as if it were the journaled `migrate` runner.
const MIGRATE_OK =
  /pnpm\s+-w\s+run\s+db:migrate(?=\s|;|$)|pnpm\s+--filter\s+@venue\/db\s+migrate(?=\s|;|$)/;
// The broken root-script form: only resolves from the repo root, not from apps/web.
const MIGRATE_BROKEN = /pnpm\s+db:migrate(?=\s|;|$)/;
const BUILD_STEP = "turbo run build";

describe("vercel.json buildCommand", () => {
  it("migrates the @venue/db package before the Next build", () => {
    const cmd = readBuildCommand();
    const migrateAt = cmd.search(MIGRATE_OK);
    const buildAt = cmd.indexOf(BUILD_STEP);
    expect(migrateAt, "no CWD-independent db:migrate step found").toBeGreaterThanOrEqual(0);
    expect(buildAt, "no `turbo run build` step found").toBeGreaterThanOrEqual(0);
    expect(migrateAt, "migrate must run before the build").toBeLessThan(buildAt);
  });

  it("does not use the bare root `pnpm db:migrate` (unresolvable from Root Directory apps/web)", () => {
    expect(readBuildCommand()).not.toMatch(MIGRATE_BROKEN);
  });
});
