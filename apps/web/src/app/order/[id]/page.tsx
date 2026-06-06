import { ClassPlanSummary } from "@venue/ui";
import { notFound } from "next/navigation";
import QRCode from "qrcode";

// INTEGRATOR: swap to `@/lib/store` once Lane A merges `getBooking` (see _data/bookings.ts).
import { getBooking } from "../_data/bookings";
import { CopyLinkButton } from "./copy-link-button";

/** Absolute origin for the share URL + QR. Falls back to localhost in dev/test. */
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");

/**
 * Read-only shareable class plan. Renders the PERSISTED engine snapshot via the shared
 * <ClassPlanSummary> — money is never recomputed here (the stored BookingSummary is the source of
 * truth). A server-generated QR encodes this page's own URL for the on-stage hand-off.
 */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const booking = getBooking(id);
  if (!booking) notFound();

  const shareUrl = `${SITE_URL}/order/${booking.id}`;
  const ref = booking.summary.bookingRef ?? booking.ref;
  const qrDataUrl = await QRCode.toDataURL(shareUrl, { margin: 1, width: 200 });

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-[var(--apg-violet)] uppercase">
            ✓ Confirmed
          </p>
          <h1 className="apg-display mt-2 text-3xl text-[var(--apg-ink)]">Class plan {ref}</h1>
          <p className="mt-1 text-sm text-[var(--apg-slate-500)]">
            Booking reference{" "}
            <span className="apg-num font-medium text-[var(--apg-slate-700)]">{ref}</span>
          </p>
        </div>
        <CopyLinkButton url={shareUrl} />
      </header>

      <div className="mt-6 rounded-[var(--apg-radius-lg)] border border-[var(--apg-slate-200)] bg-white p-5 shadow-[var(--apg-shadow-md)]">
        <ClassPlanSummary summary={booking.summary} locale={booking.locale} />
      </div>

      <figure className="apg-cosmos mt-8 flex flex-col items-center gap-3 rounded-[var(--apg-radius-lg)] px-6 py-8">
        <div className="rounded-[var(--apg-radius-md)] bg-white p-3 shadow-[var(--apg-shadow-md)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- server-generated data-URL QR, no remote asset to optimize. */}
          <img src={qrDataUrl} alt="Scan to open this class plan" width={200} height={200} />
        </div>
        <figcaption className="text-sm text-[var(--apg-slate-200)]">
          Scan to open this class plan
        </figcaption>
      </figure>
    </main>
  );
}
