import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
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

/** LLMok base URL — OpenAI-compatible (`/v1/chat/completions`, Bearer auth). */
const LLMOK_BASE_URL = "https://burn.llmok.app/v1";
// Must be an OpenAI-format model on LLMok (the gpt-5.x family). LLMok routes Claude
// ids through the Anthropic messages API, which this OpenAI-compatible client can't call.
const LLMOK_DEFAULT_MODEL = "gpt-5.4-mini";

/**
 * The LLMok model — an OpenAI-compatible provider (https://llmok.app). A cheaper,
 * single-key alternative to OpenRouter; selected via `AI_PROVIDER=llmok`.
 */
export function llmokModel(
  opts: { apiKey?: string; baseURL?: string; model?: string } = {},
): LanguageModel {
  const provider = createOpenAICompatible({
    name: "llmok",
    baseURL: opts.baseURL ?? (process.env.LLMOK_BASE_URL?.trim() || LLMOK_BASE_URL),
    apiKey: opts.apiKey ?? process.env.LLMOK_API_KEY ?? "",
  });
  return provider(opts.model ?? (process.env.LLMOK_MODEL?.trim() || LLMOK_DEFAULT_MODEL));
}

/**
 * Resolve the concierge chat model from env, or null when no key is configured (the
 * route then runs the deterministic offline turn). `AI_PROVIDER` selects the provider
 * (`openrouter` | `llmok`); with no selector, infer from whichever key is present.
 * An explicit `apiKey` forces OpenRouter (back-compat for direct callers).
 */
export function selectConciergeModel(opts: { apiKey?: string } = {}): LanguageModel | null {
  if (opts.apiKey) return conciergeModel({ apiKey: opts.apiKey });
  const provider = (process.env.AI_PROVIDER ?? "").trim().toLowerCase();
  const openrouterKey = process.env.OPENROUTER_API_KEY ?? "";
  const llmokKey = process.env.LLMOK_API_KEY ?? "";
  // Honor the selector when its key is present; otherwise fall back to whichever key
  // IS configured (OpenRouter preferred) so a usable key is never silently ignored.
  if (provider === "llmok" && llmokKey) return llmokModel();
  if (provider === "openrouter" && openrouterKey) return conciergeModel({ apiKey: openrouterKey });
  if (openrouterKey) return conciergeModel({ apiKey: openrouterKey });
  if (llmokKey) return llmokModel();
  return null;
}
