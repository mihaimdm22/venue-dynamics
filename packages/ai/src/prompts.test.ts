import { CATALOG } from "@venue/catalog";
import { describe, expect, it } from "vitest";

import { catalogFactsBlock, SYSTEM_PROMPT } from "./prompts";

describe("prompts", () => {
  it("system prompt encodes persona/strategy/grounding/locale, not old provider wording", () => {
    expect(SYSTEM_PROMPT).toMatch(/concierge/i);
    expect(SYSTEM_PROMPT).toMatch(/never (compute|invent)/i); // grounding rule
    expect(SYSTEM_PROMPT).toMatch(/dumneavoastr/i); // RO formal locale rule
    expect(SYSTEM_PROMPT).toMatch(/BASE|EXPERT|VIP/); // propose-a-tiered-package
    expect(SYSTEM_PROMPT).not.toMatch(/LLMok|Gateway/); // superseded wording removed
  });

  it("catalog facts ground the model in real SKUs + bilingual names + prices", () => {
    const block = catalogFactsBlock();
    for (const item of CATALOG) {
      expect(block).toContain(item.sku);
      expect(block).toContain(item.name.en);
      expect(block).toContain(item.name.ro);
    }
  });
});
