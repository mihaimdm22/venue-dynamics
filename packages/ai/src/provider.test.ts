import { afterEach, describe, expect, it } from "vitest";

import {
  conciergeModel,
  llmokModel,
  MODEL_IDS,
  resolveModelIds,
  selectConciergeModel,
} from "./provider";

const ENV = { ...process.env };
afterEach(() => {
  process.env = { ...ENV };
});

describe("provider", () => {
  it("defaults: a primary model plus a 3-vendor fallback list", () => {
    delete process.env.OPENROUTER_MODEL;
    delete process.env.OPENROUTER_FALLBACK_MODELS;
    const ids = resolveModelIds();
    expect(ids.primary).toMatch(/\//); // OpenRouter "vendor/model" form
    expect(ids.fallback.length).toBeGreaterThanOrEqual(2);
    const vendors = new Set([ids.primary, ...ids.fallback].map((m) => m.split("/")[0]));
    expect(vendors.size).toBeGreaterThanOrEqual(3); // distinct vendors for resilience
  });

  it("env overrides win and blanks are trimmed out", () => {
    process.env.OPENROUTER_MODEL = "anthropic/claude-opus-4.8";
    process.env.OPENROUTER_FALLBACK_MODELS = "openai/gpt-4o-mini, ,google/gemini-2.0-flash-001";
    const ids = resolveModelIds();
    expect(ids.primary).toBe("anthropic/claude-opus-4.8");
    expect(ids.fallback).toEqual(["openai/gpt-4o-mini", "google/gemini-2.0-flash-001"]);
  });

  it("conciergeModel returns a LanguageModel without a network call", () => {
    const model = conciergeModel({ apiKey: "sk-test" });
    expect(model).toBeTruthy();
    expect(typeof (model as { modelId?: string }).modelId).toBe("string");
  });

  it("conciergeModel honors an explicit model override", () => {
    const model = conciergeModel({ apiKey: "sk-test", model: "google/gemini-2.0-flash-001" });
    expect((model as { modelId?: string }).modelId).toBe("google/gemini-2.0-flash-001");
  });

  it("conciergeModel() with no args falls back to the env/default key without throwing", () => {
    delete process.env.OPENROUTER_API_KEY;
    const model = conciergeModel();
    expect((model as { modelId?: string }).modelId).toBe("anthropic/claude-sonnet-4.5");
  });

  it("MODEL_IDS exposes the resolved default set", () => {
    expect(MODEL_IDS.primary).toBeTruthy();
    expect(Array.isArray(MODEL_IDS.fallback)).toBe(true);
  });
});

describe("provider selection (OpenRouter | LLMok)", () => {
  it("llmokModel targets the LLMok endpoint with the default model", () => {
    delete process.env.LLMOK_MODEL;
    const m = llmokModel({ apiKey: "sk-test" });
    expect((m as { modelId?: string }).modelId).toBe("gpt-5.4-mini");
  });

  it("llmokModel honors LLMOK_MODEL override", () => {
    process.env.LLMOK_MODEL = "gpt-4o";
    expect((llmokModel({ apiKey: "sk-test" }) as { modelId?: string }).modelId).toBe("gpt-4o");
  });

  it("selectConciergeModel picks LLMok when AI_PROVIDER=llmok and a key is set", () => {
    process.env.AI_PROVIDER = "llmok";
    process.env.LLMOK_API_KEY = "sk-llmok";
    delete process.env.LLMOK_MODEL;
    delete process.env.OPENROUTER_API_KEY;
    expect((selectConciergeModel() as { modelId?: string }).modelId).toBe("gpt-5.4-mini");
  });

  it("selectConciergeModel picks OpenRouter when AI_PROVIDER=openrouter and a key is set", () => {
    process.env.AI_PROVIDER = "openrouter";
    process.env.OPENROUTER_API_KEY = "sk-or";
    expect((selectConciergeModel() as { modelId?: string }).modelId).toMatch(/\//);
  });

  it("selectConciergeModel infers the provider from whichever key is present", () => {
    delete process.env.AI_PROVIDER;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.LLMOK_MODEL;
    process.env.LLMOK_API_KEY = "sk-llmok";
    expect((selectConciergeModel() as { modelId?: string }).modelId).toBe("gpt-5.4-mini");
  });

  it("selectConciergeModel returns null when no key is configured (offline)", () => {
    delete process.env.AI_PROVIDER;
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.LLMOK_API_KEY;
    expect(selectConciergeModel()).toBeNull();
  });

  it("falls back to an available key when the selected provider has none (never ignores a usable key)", () => {
    process.env.AI_PROVIDER = "openrouter"; // selector says OpenRouter...
    delete process.env.OPENROUTER_API_KEY; // ...but only an LLMok key is set
    delete process.env.LLMOK_MODEL;
    process.env.LLMOK_API_KEY = "sk-llmok";
    expect((selectConciergeModel() as { modelId?: string }).modelId).toBe("gpt-5.4-mini");
  });

  it("an explicit apiKey override forces OpenRouter (back-compat)", () => {
    expect(
      (selectConciergeModel({ apiKey: "sk-or-override" }) as { modelId?: string }).modelId,
    ).toMatch(/\//);
  });
});
