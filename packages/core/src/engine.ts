import { findItem } from "@venue/catalog";
import {
  type BookingSummary,
  type Cart,
  type MutationResult,
  type SummaryLine,
  VAT_RATE,
  type Violation,
} from "@venue/contracts";

import { money, roundBani } from "./money";

/**
 * LLM proposes, deterministic code disposes. The model never computes a price.
 * computeSummary is pure: (cart) -> BookingSummary, prices resolved from catalog.
 */
export function computeSummary(cart: Cart): BookingSummary {
  const lines: SummaryLine[] = [];
  let subtotalBani = 0;

  for (const ci of cart.items) {
    const item = findItem(ci.sku);
    if (!item) continue;
    const multiplier =
      item.unit === "per_graduate" || item.unit === "per_attendee" ? cart.classSize : 1;
    const lineBani = item.priceBani * ci.qty * multiplier;
    subtotalBani += lineBani;
    lines.push({
      sku: item.sku,
      label: item.name[cart.locale],
      qty: ci.qty,
      unit: item.unit,
      unitPrice: money(item.priceBani),
      lineTotal: money(lineBani),
      appliedRules: [],
    });
  }

  const totalBani = subtotalBani; // prices are VAT-inclusive
  const vatBani = totalBani - roundBani(totalBani / (1 + VAT_RATE / 100));

  return {
    lines,
    subtotal: money(subtotalBani),
    total: money(totalBani),
    vat: money(vatBani),
    perGraduate: cart.classSize > 0 ? money(roundBani(totalBani / cart.classSize)) : null,
  };
}

export function validate(cart: Cart): Violation[] {
  const violations: Violation[] = [];
  for (const ci of cart.items) {
    const item = findItem(ci.sku);
    if (item?.minParticipants && cart.classSize < item.minParticipants) {
      violations.push({
        rule: "MIN_PARTICIPANTS",
        sku: item.sku,
        message: {
          en: `${item.name.en} needs at least ${item.minParticipants} graduates.`,
          ro: `${item.name.ro} necesită minim ${item.minParticipants} absolvenți.`,
        },
      });
    }
  }
  return violations;
}

export function applyMutation(cart: Cart): MutationResult {
  return { cart, summary: computeSummary(cart), violations: validate(cart), why: [] };
}
