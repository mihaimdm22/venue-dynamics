import { EUR_DISPLAY_RATE, type Locale, type Money } from "@venue/contracts";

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

/**
 * Human display string, e.g. `formatMoney(163115) === "1.631,15 RON"`.
 *
 * Manual grouping (not Intl) so golden strings never drift with ICU/CLDR changes.
 * NOTE: the EUR branch is **cent-precise** (`"326,23 EUR"`) and is intentionally
 * finer than `Money.eur`, which is the whole-euro contract field (`money(163115).eur === 326`).
 * Do not "align" them — both representations are deliberate and golden-tested.
 */
export function formatMoney(
  bani: number,
  currency: "RON" | "EUR" = "RON",
  locale: Locale = "ro",
): string {
  const amount = currency === "EUR" ? bani / 100 / EUR_DISPLAY_RATE : bani / 100;
  const cents = roundBani(Math.abs(amount) * 100);
  const intPart = Math.floor(cents / 100).toString();
  const dec = (cents % 100).toString().padStart(2, "0");
  const groupSep = locale === "ro" ? "." : ",";
  const decSep = locale === "ro" ? "," : ".";
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  return `${amount < 0 ? "-" : ""}${grouped}${decSep}${dec} ${currency}`;
}
