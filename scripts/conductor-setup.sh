#!/usr/bin/env bash
#
# Conductor workspace setup — runs once when a new workspace is created.
# Wired up via conductor.json -> scripts.setup. Runs from the workspace root.
#
# Steps: install deps -> load local env -> apply DB migrations.
# Leaves the workspace ready to `pnpm dev` (code) and `pnpm verify` (test).
set -euo pipefail

echo "▸ Toolchain: node $(node -v 2>/dev/null || echo '?') · pnpm $(pnpm -v 2>/dev/null || echo '?')  (repo wants node >=22, see .nvmrc)"

echo "▸ Installing dependencies — pnpm install"
pnpm install

# Load gitignored env (copied into the workspace by .worktreeinclude) so
# drizzle-kit sees DATABASE_URL_UNPOOLED. Next.js loads .env.local itself at dev.
set -a
if [ -f .env.local ]; then . ./.env.local; fi
if [ -f .env ]; then . ./.env; fi
set +a

if [ -n "${DATABASE_URL_UNPOOLED:-}" ] || [ -n "${DATABASE_URL:-}" ]; then
  echo "▸ Applying database migrations — pnpm db:migrate"
  pnpm db:migrate
else
  echo "▸ No DATABASE_URL found — skipping migrations (workspace still ready to code)."
  echo "  cp .env.example .env.local, add the Neon URLs, then run: pnpm db:migrate"
fi

echo "✓ Workspace ready.  Code → pnpm dev (or the Run button) · Test → pnpm verify"
