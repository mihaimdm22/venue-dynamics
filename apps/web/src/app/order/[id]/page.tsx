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
    <main className="mx-auto max-w-2xl px-6 py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-emerald-600 uppercase">
            Confirmed
          </p>
          <h1 className="mt-1 text-lg font-semibold">Class plan {ref}</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Booking reference <span className="font-medium text-zinc-700">{ref}</span>
          </p>
        </div>
        <CopyLinkButton url={shareUrl} />
      </header>

      <div className="mt-6">
        <ClassPlanSummary summary={booking.summary} locale={booking.locale} />
      </div>

      <figure className="mt-8 flex flex-col items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- server-generated data-URL QR, no remote asset to optimize. */}
        <img src={qrDataUrl} alt="Scan to open this class plan" width={200} height={200} />
        <figcaption className="text-xs text-zinc-500">Scan to open this class plan</figcaption>
      </figure>
    </main>
  );
}
