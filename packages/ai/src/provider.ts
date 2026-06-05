import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { LanguageModel } from "ai";

/**
 * One place owns AI provider config. OpenRouter is THE provider; the rest of the
 * app stays provider-agnostic through the `ai` SDK. Model ids are env-overridable,
 * never hardcoded magic — the defaults route across THREE vendors for resilience.
 */
const DEFAULTS = {
  primary: "anthropic/claude-sonnet-4.5",
  fallback: ["openai/gpt-4o-mini", "google/gemini-2.0-flash-001"],
} as const;

export interface ModelIds {
  primary: string;
  fallback: string[];
}

export function resolveModelIds(): ModelIds {
  const primary = process.env.OPENROUTER_MODEL?.trim() || DEFAULTS.primary;
  const fallbackEnv = process.env.OPENROUTER_FALLBACK_MODELS?.trim();
  const fallback = fallbackEnv
    ? fallbackEnv
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : [...DEFAULTS.fallback];
  return { primary, fallback };
}

/** Snapshot of the resolved ids at import time (convenience for callers/logging). */
export const MODEL_IDS: ModelIds = resolveModelIds();

export function getOpenRouter(apiKey: string = process.env.OPENROUTER_API_KEY ?? "") {
  return createOpenRouter({ apiKey });
}

/**
 * The concierge chat model. OpenRouter's native model-fallback routing is wired
 * via `extraBody.models` so a primary outage transparently fails over to the
 * fallback list. Construction does no network I/O.
 */
export function conciergeModel(opts: { apiKey?: string; model?: string } = {}): LanguageModel {
  const ids = resolveModelIds();
  const openrouter = getOpenRouter(opts.apiKey);
  const modelId = opts.model ?? ids.primary;
  return openrouter.chat(modelId, {
    extraBody: { models: [modelId, ...ids.fallback] },
  });
}
