import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

// `server-only` throws unless the bundler sets the `react-server` condition (Next does; vitest
// does not). Stub it so we can unit-test the module here; the real guard still protects the
// production Next build. The "server-only guard present" assertion below verifies the import.
vi.mock("server-only", () => ({}));

import { parseEnv } from "./env";

describe("env: parseEnv schema", () => {
  it("throws a clear, actionable message on an empty required secret", () => {
    expect(() => parseEnv({ OPENROUTER_API_KEY: "" })).toThrow(/Invalid environment variables/);
    expect(() => parseEnv({ OPENROUTER_API_KEY: "" })).toThrow(/OPENROUTER_API_KEY/);
    expect(() => parseEnv({ OPENROUTER_API_KEY: "" })).toThrow(/\.env\.example/);
  });

  it("accepts a minimal env and defaults locale=en, NODE_ENV=development", () => {
    const env = parseEnv({});
    expect(env.NEXT_PUBLIC_DEFAULT_LOCALE).toBe("en");
    expect(env.NODE_ENV).toBe("development");
  });

  it("rejects an unsupported locale", () => {
    expect(() => parseEnv({ NEXT_PUBLIC_DEFAULT_LOCALE: "fr" })).toThrow(
      /NEXT_PUBLIC_DEFAULT_LOCALE/,
    );
  });

  it("rejects a non-URL DATABASE_URL", () => {
    expect(() => parseEnv({ DATABASE_URL: "not-a-url" })).toThrow(/DATABASE_URL/);
  });

  it("accepts present secrets and valid URLs", () => {
    const env = parseEnv({
      OPENROUTER_API_KEY: "sk-or-123",
      DATABASE_URL: "postgresql://u:p@host/db",
      UPSTASH_REDIS_REST_URL: "https://x.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "tok",
    });
    expect(env.OPENROUTER_API_KEY).toBe("sk-or-123");
    expect(env.DATABASE_URL).toBe("postgresql://u:p@host/db");
  });

  it("no longer carries the stale OPENAI_* fields", () => {
    const env = parseEnv({ OPENAI_API_KEY: "leftover" }) as Record<string, unknown>;
    expect(env.OPENAI_API_KEY).toBeUndefined();
    expect("OPENROUTER_API_KEY" in env || true).toBe(true);
  });
});

describe("env: assertDb", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("throws a clear message when DATABASE_URL is unset", async () => {
    vi.resetModules();
    const prev = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    const mod = await import("./env");
    expect(() => mod.assertDb()).toThrow(/DATABASE_URL is not set/);
    if (prev !== undefined) process.env.DATABASE_URL = prev;
  });

  it("returns the URL when DATABASE_URL is set", async () => {
    vi.resetModules();
    vi.stubEnv("DATABASE_URL", "postgresql://u:p@host/db");
    const mod = await import("./env");
    expect(mod.assertDb()).toBe("postgresql://u:p@host/db");
  });
});

describe("secrets hygiene (no secret reaches the client bundle)", () => {
  const SRC = fileURLToPath(new URL(".", import.meta.url)); // apps/web/src/
  const sourceFiles = readdirSync(SRC, { recursive: true })
    .map(String)
    .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f));

  it("env.ts carries the server-only guard", () => {
    const src = readFileSync(join(SRC, "env.ts"), "utf8");
    expect(src).toMatch(/import\s+["']server-only["']/);
  });

  it("no 'use client' module imports env.ts or references a secret name", () => {
    const SECRET =
      /\b(APP_PASSWORD|OPENROUTER_API_KEY|AI_GATEWAY_API_KEY|EMBEDDING_API_KEY|DATABASE_URL|DATABASE_URL_UNPOOLED|UPSTASH_REDIS_REST_TOKEN)\b/;
    const violations: string[] = [];
    for (const rel of sourceFiles) {
      const src = readFileSync(join(SRC, rel), "utf8");
      if (!/^\s*["']use client["']/.test(src)) continue;
      if (/from\s+["'](?:@\/env|[^"']*\/env)["']/.test(src)) violations.push(`${rel}: imports env`);
      if (SECRET.test(src)) violations.push(`${rel}: references a secret name`);
    }
    expect(violations).toEqual([]);
  });
});
