/**
 * Deterministic, key-free promptfoo provider — the I7 stand-in for the LLM concierge so the eval
 * suite runs in CI WITHOUT an API key. It mirrors the keyword tool-selection logic currently on
 * `main` (apps/web/src/app/api/chat/route.ts): given a user message, it emits the sequence of TOOL
 * CALLS the agent should make + the resulting SKU selection. When I2 lands the real LLM, point the
 * config's provider at the live model (key-gated) and keep these same assertions.
 *
 * Output: JSON string { tools: [{name,args}], skus: string[], classSize, outdoor }.
 */
export function selectTools(message) {
  const text = String(message).toLowerCase();
  const tools = [];
  let pkg = null;
  const extras = [];
  let outdoor = false;

  // Class size: anchored to a graduates/students mention (EN + RO stems), like the route parser.
  const sizeMatch = text.match(/(\d{1,4})\s*(?:grad|stud|absolv|elev|persoan)/);
  const classSize = sizeMatch ? Number(sizeMatch[1]) : null;
  if (classSize !== null) tools.push({ name: "setClassSize", args: { classSize } });

  // One package at a time (VIP > Expert > Base), highest intent wins.
  if (text.includes("vip")) pkg = "PKG_VIP";
  else if (text.includes("expert")) pkg = "PKG_EXPERT";
  else if (text.includes("base") || text.includes("basic")) pkg = "PKG_BASE";
  if (pkg) tools.push({ name: "addItem", args: { sku: pkg } });

  if (text.includes("outdoor")) {
    outdoor = true;
    tools.push({ name: "setOutdoor", args: { outdoor: true } });
  }
  if (text.includes("album")) {
    extras.push("ALBUM_I");
    tools.push({ name: "addItem", args: { sku: "ALBUM_I" } });
  }
  if (text.includes("banquet") || text.includes("banchet")) {
    extras.push("BANQUET");
    tools.push({ name: "addItem", args: { sku: "BANQUET" } });
  }

  const skus = [...(pkg ? [pkg] : []), ...(outdoor ? ["OUTDOOR"] : []), ...extras];
  return { tools, skus, classSize, outdoor };
}

export default class KeywordConciergeProvider {
  id() {
    return "keyword-concierge";
  }

  async callApi(prompt) {
    return { output: JSON.stringify(selectTools(prompt)) };
  }
}
