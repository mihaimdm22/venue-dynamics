import { afterEach, describe, expect, it } from "vitest";

import { conciergeModel, MODEL_IDS, resolveModelIds } from "./provider";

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
