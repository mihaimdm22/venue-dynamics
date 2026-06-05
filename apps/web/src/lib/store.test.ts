import { describe, expect, it } from "vitest";

import { getCart, setCart } from "./store";

/** Cross-cutting test for the demo's in-memory cart store (apps/web lib, not a feature-lane unit). */
describe("in-memory cart store", () => {
  it("creates a sane default cart for an unseen chatId", () => {
    const cart = getCart("new-chat-1");
    expect(cart).toMatchObject({
      chatId: "new-chat-1",
      persona: "class_rep",
      classSize: 1,
      outdoor: false,
      items: [],
    });
  });

  it("returns the same cart instance on repeat reads (stable identity)", () => {
    const a = getCart("stable-chat");
    const b = getCart("stable-chat");
    expect(b).toBe(a);
  });

  it("persists mutations through setCart", () => {
    const cart = getCart("persist-chat");
    setCart({ ...cart, classSize: 150, items: [{ sku: "PKG_VIP", qty: 1 }] });
    const reloaded = getCart("persist-chat");
    expect(reloaded.classSize).toBe(150);
    expect(reloaded.items).toEqual([{ sku: "PKG_VIP", qty: 1 }]);
  });

  it("keeps carts isolated per chatId", () => {
    getCart("chat-a");
    setCart({ ...getCart("chat-a"), classSize: 99 });
    expect(getCart("chat-b").classSize).toBe(1);
  });
});
