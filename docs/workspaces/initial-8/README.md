# Initial 8 — independent, run-now wave

Eight workspaces that **build only on `main`** and **don't depend on each other**, so you launch
all 8 in parallel tonight and merge them cleanly. They establish the production-grade foundation
(Neon+pgvector DB, OpenRouter AI, shadcn design system, the engine, security, 90% testing,
Vercel+Neon deploy) and the public **landing**. The 21 feature workspaces in `../` are the backlog
that fans out after these land. Full rationale + the locked stack + independence rules are in
[`../00-MASTER-PLAN.md`](../00-MASTER-PLAN.md) (the "REVISION" section at the top).

| #      | Brief                                                                                   | One-line                                                                       |
| ------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **I1** | [Database — Neon + pgvector + Drizzle](./I1-database-neon-pgvector-drizzle.md)          | migrations + idempotent seeders + drivers + test DB + real catalog seed        |
| **I2** | [AI — OpenRouter + Vercel AI SDK](./I2-ai-openrouter-vercel-aisdk.md)                   | provider via `@openrouter/ai-sdk-provider`, agent loop, typed tools, streaming |
| **I3** | [Design system — shadcn/ui + shell + navbar](./I3-design-system-shadcn-shell-navbar.md) | shadcn init + Apogee theme + app shell + app-switcher navbar                   |
| **I4** | [Pricing & rules engine](./I4-pricing-rules-engine.md)                                  | pure engine, R1–R13 + optimizeForBudget, exhaustive golden tests               |
| **I5** | [Landing — About/Story/Market/Everything/Team](./I5-landing-about-story-market-team.md) | the public story, self-contained, brand-accurate, EN/RO                        |
| **I6** | [Security hardening](./I6-security-hardening.md)                                        | middleware, env validation, CSP/headers, rate limits, SECURITY.md              |
| **I7** | [Testing & QA — 90% real coverage](./I7-testing-qa-90-coverage.md)                      | vitest+RTL+Playwright+axe+promptfoo, enforced coverage gate, real tests        |
| **I8** | [Vercel + Neon deploy + CI/CD](./I8-vercel-neon-deploy-cicd.md)                         | CI, preview deploys, Neon branching, /api/health, reliability pages            |

## How to run

For each: new Conductor workspace off `main` → paste that brief's **Initial prompt** → it runs its
6-step workflow (orient → plan → `/autoplan` the plan → TDD build → `pnpm verify` → `/ship` PR).
All 8 open PRs; none auto-merge. In the morning, run one `pnpm install` on the integration branch
(reconciles the lockfile) and merge.

## The three things every one of the 8 obeys

1. **Independent** — build on `main` only; don't import another lane's new code; don't edit
   `packages/contracts` (keep new types local).
2. **Industry standard** — conventional tooling, no shortcuts; the locked stack in the master plan.
3. **Real ≥90% coverage** — tests assert behavior, not existence. No filler.
