import { generateText } from "ai";
import { describe, expect, it } from "vitest";

import { conciergeModel, llmokModel } from "./provider";

/** Proves the real OpenRouter provider wires up. Skips cleanly in CI (no key). */
describe.skipIf(!process.env.OPENROUTER_API_KEY)("OpenRouter live smoke", () => {
  it("completes a one-word turn through the real provider", async () => {
    const { text } = await generateText({
      model: conciergeModel(),
      prompt: "Reply with the single word: ready",
    });
    expect(text.toLowerCase()).toContain("ready");
  }, 30_000);
});

/** Proves the real LLMok (OpenAI-compatible) provider wires up. Skips without a key. */
describe.skipIf(!process.env.LLMOK_API_KEY)("LLMok live smoke", () => {
  it("completes a one-word turn through LLMok", async () => {
    const { text } = await generateText({
      model: llmokModel(),
      prompt: "Reply with the single word: ready",
    });
    expect(text.toLowerCase()).toContain("ready");
  }, 30_000);
});
