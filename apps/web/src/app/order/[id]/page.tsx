/** Read-only shareable class plan. Renders from persisted engine snapshot (stub). */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-lg font-semibold">Class plan {id}</h1>
      <p className="mt-2 text-sm text-zinc-500">
        Shareable summary (stub). Lane B loads booking {id} from Neon and renders the shared
        ClassPlanSummary here in EN/RO with a QR.
      </p>
    </main>
  );
}
