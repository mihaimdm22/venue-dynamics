/**
 * Canonical public origin for absolute metadata URLs (OG / Twitter / canonical).
 *
 * The deploy env (Vercel) sets `NEXT_PUBLIC_SITE_URL`; otherwise we fall back to the
 * production domain. `||` (not `??`) on purpose: a present-but-empty value
 * (`NEXT_PUBLIC_SITE_URL=""`, a common deploy-dashboard footgun) must fall back too —
 * `new URL("")` throws and would crash the root layout at render.
 *
 * Read from raw `process.env` rather than the `server-only` `env.ts`, so this module can be
 * pulled into the page `metadata` exports that vitest imports directly. `env.ts` still
 * validates the var as a URL at server boot.
 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.sussur.online";
