import type { BookingSummary, Locale } from "@venue/contracts";

import { Card } from "./components/ui/card";

/**
 * Shared itemized summary. Rendered by BOTH the in-chat confirmed state AND the
 * read-only /order/[id] share page, so the QR artifact is identical.
 */
export function ClassPlanSummary({
  summary,
  locale = "en",
}: {
  summary: BookingSummary;
  locale?: Locale;
}) {
  const nf = new Intl.NumberFormat(locale === "ro" ? "ro-RO" : "en-US");
  return (
    <Card className="p-4">
      <table className="w-full text-sm">
        <tbody>
          {summary.lines.map((l) => (
            <tr key={l.sku} className="border-border border-b">
              <td className="py-1">{l.label}</td>
              <td className="py-1 text-right tabular-nums">×{l.qty}</td>
              <td className="py-1 text-right tabular-nums">{nf.format(l.lineTotal.ron)} RON</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex items-baseline justify-between font-semibold">
        <span>{locale === "ro" ? "Total (TVA inclus)" : "Total (VAT incl.)"}</span>
        <span className="tabular-nums">
          {nf.format(summary.total.ron)} RON · ≈{summary.total.eur} €
        </span>
      </div>
      {summary.perGraduate ? (
        <div className="text-muted-foreground mt-1 text-right text-xs">
          {nf.format(summary.perGraduate.ron)} RON / {locale === "ro" ? "absolvent" : "graduate"}
        </div>
      ) : null}
    </Card>
  );
}
