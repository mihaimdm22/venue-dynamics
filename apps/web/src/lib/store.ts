import type { Cart } from "@venue/contracts";

/** Dev-only in-memory cart store keyed by chatId. Production: @venue/db. */
const carts = new Map<string, Cart>();

export function getCart(chatId: string): Cart {
  let cart = carts.get(chatId);
  if (!cart) {
    cart = {
      chatId,
      persona: "class_rep",
      classSize: 1,
      outdoor: false,
      ceremonyDateISO: null,
      locale: "en",
      items: [],
    };
    carts.set(chatId, cart);
  }
  return cart;
}

export function setCart(cart: Cart): void {
  carts.set(cart.chatId, cart);
}
