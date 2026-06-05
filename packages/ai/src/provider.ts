/** Provider config resolved from env — apps/web builds the AI SDK model from this. */
export function getProviderConfig() {
  return {
    kind: (process.env.AI_PROVIDER ?? "openai-compatible") as "openai-compatible" | "gateway",
    apiKey: process.env.OPENAI_API_KEY ?? process.env.AI_GATEWAY_API_KEY ?? "",
    baseURL: process.env.OPENAI_BASE_URL ?? "https://api.llmok.app/v1",
    model: process.env.AI_MODEL ?? "gpt-4o-mini",
  };
}
