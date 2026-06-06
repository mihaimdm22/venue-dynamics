// Server-only env validation (lane I6). The `server-only` import makes this module a hard
// error if it is ever pulled into a `'use client'` graph, so secret NAMES + values can never
// reach the browser bundle. Do not import this file from a client component.
import "server-only";

import { z } from "zod";

/**
 * Required secrets are `min(1)`: present-but-empty (`KEY=""`) FAILS fast rather than silently
 * behaving like "unset". Everything is `.optional()` because the demo boots without external
 * services (in-memory store + keyword stub); use `assertDb()` / provider guards at the point of
 * use to fail fast when a feature actually needs its secret.
 *
 * ── To add a new env var ─────────────────────────────────────────────────────────────────────
 *   1. Add the field to `envSchema` below (use `secret.optional()` for credentials).
 *   2. Add `KEY=""` (or an example value) to `.env.example` — the single additive source of truth.
 *   3. Read it via `env.KEY` (never `process.env` directly) so it is validated + typed.
 * Client-exposed values MUST be prefixed `NEXT_PUBLIC_` and must never be a secret.
 * ─────────────────────────────────────────────────────────────────────────────────────────────
 */
const secret = z.string().min(1, "must not be empty");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // ── Database (Neon Postgres) ──
  DATABASE_URL: z.string().url().optional(),
  DATABASE_URL_UNPOOLED: z.string().url().optional(),

  // ── AI provider (OpenRouter via the Vercel AI SDK) — replaces the stale OPENAI_* refs ──
  OPENROUTER_API_KEY: secret.optional(),
  OPENROUTER_BASE_URL: z.string().url().optional(),
  AI_GATEWAY_API_KEY: secret.optional(),
  EMBEDDING_API_KEY: secret.optional(),

  // ── App / auth ──
  APP_PASSWORD: secret.optional(),

  // ── Rate-limit backend (optional; in-memory limiter is used when absent) ──
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: secret.optional(),

  // ── Client-exposed (safe) ──
  NEXT_PUBLIC_DEFAULT_LOCALE: z.enum(["en", "ro"]).default("en"),
  // Canonical public origin for absolute metadata URLs (OG/Twitter/canonical). Consumed via
  // `lib/site-url.ts` (raw process.env, kept out of the server-only graph); validated here as a
  // URL at server boot when present.
  NEXT_PUBLIC_SITE_URL: z.string().url().optional(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Validate a raw env bag. Pure + exported so the failure path is testable without mutating the
 * real `process.env`. Throws a single aggregated, actionable message on any invalid var.
 */
export function parseEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(
      `Invalid environment variables — ${issues}. Check .env.local against .env.example.`,
    );
  }
  return parsed.data;
}

/** The validated environment. Importing this module fails fast on an invalid env. */
export const env: Env = parseEnv(process.env);

/** Call before any DB access; throws a clear message if `DATABASE_URL` is unset. */
export function assertDb(): string {
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set — copy .env.example to .env.local and add your Neon URL.",
    );
  }
  return env.DATABASE_URL;
}
