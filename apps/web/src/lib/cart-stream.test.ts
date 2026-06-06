import type { BookingSummary } from "@venue/contracts";
import { describe, expect, it } from "vitest";

import { latestCartSummary, messageText, type StreamMessage } from "./cart-stream";

const summary = (bani: number) => ({ total: { bani } }) as unknown as BookingSummary;

describe("cart-stream helpers", () => {
  it("latestCartSummary returns the most recent data-cart across messages", () => {
    const messages: StreamMessage[] = [
      {
        parts: [
          { type: "text", text: "hi" },
          { type: "data-cart", data: summary(100) },
        ],
      },
      {
        parts: [
          { type: "data-cart", data: summary(200) },
          { type: "data-cart", data: summary(300) },
        ],
      },
    ];
    expect(latestCartSummary(messages)?.total.bani).toBe(300); // last part of last message wins
  });

  it("latestCartSummary returns null when no data-cart has streamed yet", () => {
    expect(latestCartSummary([{ parts: [{ type: "text", text: "hello" }] }])).toBeNull();
    expect(latestCartSummary([])).toBeNull();
  });

  it("messageText concatenates text parts and ignores non-text/data parts", () => {
    const msg: StreamMessage = {
      parts: [
        { type: "text", text: "Here's " },
        { type: "data-cart", data: summary(1) },
        { type: "text", text: "your plan." },
      ],
    };
    expect(messageText(msg)).toBe("Here's your plan.");
    expect(messageText({})).toBe("");
  });
});
