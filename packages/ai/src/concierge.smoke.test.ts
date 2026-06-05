import { generateText } from "ai";
import { describe, expect, it } from "vitest";

import { conciergeModel } from "./provider";

const hasKey = !!process.env.OPENROUTER_API_KEY;

/** Proves the real OpenRouter provider wires up. Skips cleanly in CI (no key). */
describe.skipIf(!hasKey)("OpenRouter live smoke", () => {
  it("completes a one-word turn through the real provider", async () => {
    const { text } = await generateText({
      model: conciergeModel(),
      prompt: "Reply with the single word: ready",
    });
    expect(text.toLowerCase()).toContain("ready");
  }, 30_000);
});
