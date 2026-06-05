import { CATALOG } from "@venue/catalog";

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="text-xl font-semibold">Star Global — Admin</h1>
      <p className="mb-6 text-sm text-zinc-500">
        Manage offers. Adoption story: edit one catalog file (or this table) to change prices.
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-zinc-500">
            <th className="py-2">SKU</th>
            <th>Name</th>
            <th className="text-right">Price (RON)</th>
            <th>Unit</th>
          </tr>
        </thead>
        <tbody>
          {CATALOG.map((i) => (
            <tr key={i.sku} className="border-b border-zinc-100">
              <td className="py-2 font-mono text-xs">{i.sku}</td>
              <td>{i.name.en}</td>
              <td className="text-right tabular-nums">{(i.priceBani / 100).toLocaleString()}</td>
              <td className="text-zinc-500">{i.unit}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
