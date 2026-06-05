import { EUR_DISPLAY_RATE, type Money } from "@venue/contracts";

/** ROUND_HALF_UP on non-negative integers (demo math is always >= 0). */
export function roundBani(n: number): number {
  return Math.floor(n + 0.5);
}

export function money(bani: number): Money {
  return {
    bani,
    ron: bani / 100,
    eur: roundBani(bani / 100 / EUR_DISPLAY_RATE),
  };
}
