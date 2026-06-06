import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { mockChat } from "./fixtures/mock-chat";

/**
 * Automated accessibility gate: no serious/critical axe violations on the demo surfaces.
 * (serious/critical are the user-blocking tiers; minor/moderate are tracked, not gated.)
 *
 * KNOWN BASELINE: the per-rule-per-surface allowlist for pre-existing serious/critical issues in
 * source this lane (C2/I7) must not restyle. It is logged on every run (never blanket-ignored), and
 * the gate still FAILS on any NEW serious/critical violation or any rule not in the baseline.
 *
 * EMPTY as of the C2 contrast pass (2026-06-06): both prior `color-contrast` entries are resolved.
 *   - `/concierge`: the empty-state hint moved off `text-zinc-400` to `text-muted-foreground`
 *     (`--apg-fg-muted #5a6488` on white ≈ 5.8:1) — axe reports no color-contrast violation.
 *   - `/` (marketing): the landing `--text-mute` token was bumped #7d749b → #8a82a8 (≥4.5:1 on
 *     `--surface`/`--bg-2`), clearing all 9 flagged nodes (form labels, footer copy).
 * Keep this object as the seam for any future pre-existing issue; do not re-add a rule to pass.
 * See TESTING.md §a11y.
 */
const KNOWN_BASELINE: Record<string, string[]> = {};

const SURFACES = [
  { name: "landing", path: "/" },
  { name: "concierge", path: "/concierge" },
  { name: "admin", path: "/admin" },
  { name: "order share", path: "/order/demo-123" },
];

for (const surface of SURFACES) {
  test(`${surface.name} has no serious/critical a11y violations`, async ({ page }) => {
    await mockChat(page);
    await page.goto(surface.path);

    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();

    const serious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    const baseline = KNOWN_BASELINE[surface.path] ?? [];
    const blocking = serious.filter((v) => !baseline.includes(v.id));
    const knownPresent = serious.filter((v) => baseline.includes(v.id));

    for (const v of knownPresent) {
      // Keep pre-existing, lane-I3-owned issues visible without failing this lane's gate.
      console.warn(
        `[a11y baseline] ${surface.path}: ${v.id} (${v.nodes.length} node(s)) — owned by I3`,
      );
    }

    expect(blocking.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }))).toEqual(
      [],
    );
  });
}
