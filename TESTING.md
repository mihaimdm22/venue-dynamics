# TESTING.md — the test harness + the ≥90% real-coverage gate

> Owned by lane **I7**. This is the canonical definition of what a "real" test is in this repo, plus
> how to run every layer. The coverage gate is a **CI fact, not a hope**: `pnpm coverage` fails the
> build below threshold. A PR that reaches 90% with filler is **rejected in review**.

## TL;DR — commands

| Command                 | What it does                                                               |
| ----------------------- | -------------------------------------------------------------------------- |
| `pnpm test`             | Run every Vitest project (node + jsdom). Used by `pnpm verify`.            |
| `pnpm coverage`         | Run all tests **with the gate** (v8). Non-zero exit below threshold.       |
| `pnpm test:e2e`         | Playwright smoke of the demo path (builds + starts the app, model mocked). |
| `pnpm test:e2e:install` | One-time: install the Chromium browser Playwright needs.                   |
| `pnpm eval`             | promptfoo concierge tool-selection evals (key-free subset).                |
| `pnpm verify`           | typecheck + lint + `pnpm test` (the PR floor).                             |

## What "real" means (enforced in review)

A real test asserts **behavior + concrete values**. Per layer:

- **Engine (`packages/core`)** — exact **golden numbers** in `bani` _and_ RON _and_ perGraduate
  _and_ VAT literals (not re-derived from the formula under test). See `engine.test.ts`,
  `catalog.test.ts`.
- **Database (`packages/db`)** — real **migrations + seed against an ephemeral Postgres**, then
  assert rows/constraints. (Pattern below; gated — not in the default coverage run.)
- **Components (`packages/ui`, `apps/web`)** — **user-visible interactions** via Testing Library:
  render, type, click, and assert what the user sees. See `class-plan-summary.test.tsx`,
  `concierge-client.test.tsx`.
- **Agent / tools (`packages/ai`)** — deterministic assertions on **tool selection + the engine
  result** the tool returns. When the `ai` SDK lands (I2), use **`MockLanguageModelV2`** to script
  tool calls and assert the agent selects the right tool — never that it computes a price. Today the
  stand-in is the deterministic keyword route + `conciergeTools` (`tools.test.ts`).
- **e2e (Playwright)** — **real navigation + DOM** on a built app, model mocked at the network edge.
- **Evals (promptfoo)** — assert the agent **picks the right tools/SKUs** across happy path, RO,
  EN↔RO code-switch, over-cap, budget pivot.

### Banned as fake (a PR with these is rejected)

- `expect(fn).toBeDefined()` / `expect(typeof x).toBe("function")` — presence, not behavior.
- **Snapshot-only** tests with no behavioral assertion (a snapshot that just re-records the output).
- Tests that **mock the unit under test** (then you're testing the mock).
- `expect(true).toBe(true)`, `expect(1).toBe(1)`, or asserting a constant you just wrote — padding.
- Asserting only that a render "did not throw" with no query on the output.

## The harness

### Vitest workspace (Vitest 4 `test.projects`)

`vitest.config.ts` defines two projects so one command runs everything and a weak lane can't hide
behind a strong one (coverage is enforced **per area**):

- **`node`** — `environment: 'node'`. Pure logic: `packages/core`, `packages/catalog`,
  `packages/ai`, and `apps/web` route handlers / lib (`*.test.ts`). `Request`/`Response` come from
  Node 22 globals.
- **`jsdom`** — `environment: 'jsdom'` + `@vitejs/plugin-react` + `@testing-library/react`, setup in
  `test/setup-dom.ts` (jest-dom matchers + auto-`cleanup`). React components + pages
  (`packages/ui` + `apps/web` `*.test.tsx`).

> Note: Vitest 4 removed the standalone `vitest.workspace.ts` file — projects live in the root
> config's `test.projects`.

Tests are **co-located** with source (`foo.ts` → `foo.test.ts`), matching the existing engine test.

### The coverage gate

`@vitest/coverage-v8`, thresholds **lines 90 / functions 90 / statements 90 / branches 85**
(branches honestly lower per the master plan). Applied globally **and** per area
(`packages/core/**`, `packages/catalog/**`, `packages/ai/**`, `packages/ui/**`, `apps/web/**`), so
each lane's number stands on its own.

`coverage.include` is an **explicit list of the source files exercised by real tests today** — not a
blanket `src/**` — so the percentage is honest and every counted file is genuinely covered.

#### Growth contract (how lanes clear the gate)

When your lane adds real source, **add its files to `coverage.include` in `vitest.config.ts` and
write real tests to cover them.** The gate is additive — never a place to hide untested code. If you
lower a threshold or widen an exclusion, say why in your PR.

#### Documented exclusions (NOT a coverage cheat)

Each exclusion is a file that is genuinely untestable as a unit, generated, or owned/covered
elsewhere:

| Excluded                                       | Why                                                             |
| ---------------------------------------------- | --------------------------------------------------------------- |
| `**/index.ts` barrels, `packages/contracts/**` | Re-export / type-only — no runtime behavior to assert.          |
| `**/*.config.*`, `test/**`, `scripts/**`       | Tooling/config, not product behavior.                           |
| `packages/db/**`                               | Needs an ephemeral Postgres — gated; pattern below (I1 owns).   |
| `apps/web/src/app/layout.tsx`                  | RSC root layout (next-intl server) — covered by Playwright e2e. |
| `apps/web/src/env.ts`, `middleware.ts`         | I6-owned trust-boundary glue — covered by I6 + e2e.             |
| `apps/web/src/i18n/**`, `lib/logger.ts`        | Framework glue / I8-owned observability.                        |
| `apps/scraper/**`                              | Off the demo critical path.                                     |

### Proving the gate bites

Removing real coverage must turn the run red. Demonstrated on `main`:

```
# delete the chat-route test -> apps/web coverage collapses
$ mv apps/web/src/app/api/chat/route.test.ts{,.bak} && pnpm coverage; echo $?
ERROR: Coverage for lines (70.4%) does not meet global threshold (90%)
ERROR: Coverage for lines (51.66%) does not meet "apps/web/**" threshold (90%)
1                      # <- non-zero exit fails CI
$ mv apps/web/src/app/api/chat/route.test.ts{.bak,} && pnpm coverage; echo $?
0                      # <- restored, green
```

## e2e (Playwright)

`playwright.config.ts` builds + starts the **real** app (not `next dev`) on port `3100` and runs
Chromium. The model is **mocked at the network edge** (`page.route('**/api/chat', …)` in
`e2e/fixtures/mock-chat.ts`) so the suite is deterministic and needs **no API key** — and stays
valid when I2 swaps the keyword route for a real LLM.

- `e2e/demo.spec.ts` — load `/concierge` → send a message → the engine summary card builds. Runs
  **EN and RO** (via the `locale` cookie).
- `e2e/landing.spec.ts` — `/` loads; every entry link (`/concierge`, `/admin`) resolves (no 404).
- `e2e/a11y.spec.ts` — `@axe-core/playwright` on `/`, `/concierge`, `/admin`, `/order/[id]`: **no
  serious/critical** WCAG 2 A/AA violations.

### a11y known baseline (owned by I3, not I7)

`main` ships one pre-existing **serious** issue in product source I7 must not edit: `/concierge`'s
empty-state/hint text uses `text-zinc-400` (≈2.5:1 contrast on the near-white bg; WCAG AA needs
4.5:1). It is allowlisted **per rule per surface** in `e2e/a11y.spec.ts` (`KNOWN_BASELINE`) and
**logged on every run** so it stays visible — the gate still fails on any _new_ serious/critical
violation or any rule not in the baseline. The fix is a token change in the **design-system / theme
lane (I3)**; shrink the allowlist to empty when it lands.

Run: `pnpm test:e2e:install` once, then `pnpm test:e2e`.

## Evals (promptfoo)

`evals/promptfoo.config.yaml` asserts **tool selection** (happy path, RO, EN↔RO code-switch,
over-cap, budget pivot, and a no-op greeting). It runs **key-free** in CI via
`evals/provider.mjs`, a deterministic provider that mirrors the keyword tool-selection on `main`.

When I2 lands the real LLM, add a **key-gated** provider (e.g. `openai:gpt-4o-mini`) alongside the
deterministic one and keep the same assertions; CI runs the mocked subset, the keyed subset runs
where `OPENAI_API_KEY` is present.

Run: `pnpm eval`.

## The ephemeral-Postgres pattern (for `packages/db`, I1)

`packages/db` is excluded from the default gate because it needs a live database. The **real** db
test (no mocking the DB):

1. Spin an ephemeral Postgres — a `pglite` instance, a Testcontainers Postgres, or a Neon
   branch-per-PR (`DATABASE_URL` from the Neon–Vercel integration).
2. Run the **real journaled migrations** (`drizzle-kit migrate` / `migrate()` against the test URL).
3. Run the **real seeder** (`pnpm db:seed`).
4. Assert on actual rows + constraints (e.g. catalog row count, a unique/`NOT NULL` constraint
   rejects bad input via the `drizzle-zod` schemas in `packages/db/src/validation.ts`).

Gate it behind `process.env.DATABASE_URL` (`describe.skipIf(!process.env.DATABASE_URL)`), add
`packages/db/src/**` to `coverage.include`, and wire the ephemeral DB in CI (I8). No `vi.mock` of
the driver — that would test the mock, not the schema.

## Environment note

Tooling here targets **Node ≥22.22** (CI uses Node 24). On an older 22.x, `pnpm` may need
`--config.engine-strict=false` to install, and `promptfoo` will refuse to run locally — both work in
CI. Vitest, Testing Library, and Playwright run on 22.14+.
