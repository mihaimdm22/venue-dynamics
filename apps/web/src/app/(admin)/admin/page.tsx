import { CATALOG } from "@venue/catalog";

import { KnowledgeUploader } from "@/components/admin/knowledge-uploader";

export default function AdminPage() {
  return (
    <main>
      {/* Apogee hero strip */}
      <section className="apg-cosmos relative overflow-hidden px-6 pt-12 pb-16">
        <div className="apg-apex" aria-hidden="true" />
        <div className="apg-rise relative mx-auto max-w-4xl">
          <p className="text-xs font-semibold tracking-[0.18em] text-[var(--apg-gold)] uppercase">
            Star Global Academic
          </p>
          <h1 className="apg-display mt-3 text-4xl text-white sm:text-5xl">
            <span className="apg-glow-text">Admin</span> console
          </h1>
          <p className="mt-3 max-w-2xl text-[var(--apg-slate-200)]">
            Manage offers and the concierge knowledge base. Adoption story: edit one catalog file
            (or this table) to change prices.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-10 px-6 py-12">
        <KnowledgeUploader />

        <section>
          <h2 className="apg-display text-2xl text-[var(--apg-ink)]">Catalog</h2>
          <div className="mt-4 overflow-hidden rounded-[var(--apg-radius-lg)] border border-[var(--apg-slate-200)] bg-white shadow-[var(--apg-shadow-md)]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--apg-slate-200)] bg-[var(--apg-slate-100)] text-left text-[var(--apg-slate-500)]">
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 text-right font-medium">Price (RON)</th>
                  <th className="px-4 py-3 font-medium">Unit</th>
                </tr>
              </thead>
              <tbody>
                {CATALOG.map((i) => (
                  <tr
                    key={i.sku}
                    className="border-b border-[var(--apg-slate-100)] last:border-0 hover:bg-[var(--apg-slate-100)]/60"
                  >
                    <td className="apg-num px-4 py-3 text-xs text-[var(--apg-violet)]">{i.sku}</td>
                    <td className="px-4 py-3 text-[var(--apg-ink)]">{i.name.en}</td>
                    <td className="apg-num px-4 py-3 text-right text-[var(--apg-ink)]">
                      {(i.priceBani / 100).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-[var(--apg-slate-500)]">{i.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
