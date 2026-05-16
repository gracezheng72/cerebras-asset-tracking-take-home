import Link from "next/link";
import { api } from "../../lib/api-client";
import type { Asset } from "../../lib/types";

function formatLocation(asset: Asset): string {
  return [
    asset.location.site,
    asset.location.room,
    asset.location.row,
    asset.location.rack,
    asset.location.ru,
  ]
    .filter(Boolean)
    .join(" / ");
}

function stateBadgeClass(state: string): string {
  if (state === "in_service") return "bg-green-50 text-green-700 ring-green-200";
  if (state === "stored") return "bg-blue-50 text-blue-700 ring-blue-200";
  if (state === "received") return "bg-amber-50 text-amber-800 ring-amber-200";
  if (state === "disposed") return "bg-gray-100 text-gray-700 ring-gray-300";
  if (state === "rma_pending") return "bg-red-50 text-red-700 ring-red-200";
  return "bg-gray-50 text-gray-700 ring-gray-200";
}

function needsAttention(asset: Asset): boolean {
  return asset.state === "rma_pending" || asset.state === "disposed";
}

export default async function ManagerLandingPage({
  searchParams,
}: {
  searchParams?: Promise<{
    state?: string;
    site?: string;
    custodian?: string;
  }>;
}) {
  const params = await searchParams;
  const state = params?.state ?? "";
  const site = params?.site ?? "";
  const custodian = params?.custodian ?? "";

  const assets = await api.assets.list({
    state: state || undefined,
    site: site || undefined,
    custodian: custodian || undefined,
  });

  const visibleAssets = assets.slice(0, 60);
  const attentionCount = assets.filter(needsAttention).length;
  const inServiceCount = assets.filter((asset) => asset.state === "in_service").length;
  const storedCount = assets.filter((asset) => asset.state === "stored").length;
  const receivedCount = assets.filter((asset) => asset.state === "received").length;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4">
      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">Manager view</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Asset dashboard</h1>
          <p className="mt-2 max-w-3xl text-gray-600">
            Start with assets that need action, then drill into the event log when a
            tag looks wrong. The list is intentionally compact for a 60-second
            standup scan.
          </p>
        </div>

        <Link
          href="/manager/reconcile"
          className="rounded-xl bg-gray-900 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-gray-700"
        >
          Open reconciliation report
        </Link>
      </section>

      <section className="grid gap-3 md:grid-cols-4">
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Showing</p>
          <p className="mt-1 text-3xl font-bold">{assets.length}</p>
          <p className="mt-1 text-xs text-gray-500">matching assets</p>
        </div>
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Needs attention</p>
          <p className="mt-1 text-3xl font-bold">{attentionCount}</p>
          <p className="mt-1 text-xs text-gray-500">RMA or disposed</p>
        </div>
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">In service</p>
          <p className="mt-1 text-3xl font-bold">{inServiceCount}</p>
          <p className="mt-1 text-xs text-gray-500">deployed assets</p>
        </div>
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Storage / receiving</p>
          <p className="mt-1 text-3xl font-bold">{storedCount + receivedCount}</p>
          <p className="mt-1 text-xs text-gray-500">not yet deployed</p>
        </div>
      </section>

      <form className="grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-4">
        <label className="text-sm">
          <span className="font-medium text-gray-700">State</span>
          <select
            name="state"
            defaultValue={state}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          >
            <option value="">All states</option>
            <option value="received">received</option>
            <option value="stored">stored</option>
            <option value="in_service">in_service</option>
            <option value="rma_pending">rma_pending</option>
            <option value="disposed">disposed</option>
          </select>
        </label>

        <label className="text-sm">
          <span className="font-medium text-gray-700">Site</span>
          <select
            name="site"
            defaultValue={site}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          >
            <option value="">All sites</option>
            <option value="Lab-Building-A">Lab-Building-A</option>
            <option value="Lab-Building-B">Lab-Building-B</option>
            <option value="Lab-Building-C">Lab-Building-C</option>
          </select>
        </label>

        <label className="text-sm">
          <span className="font-medium text-gray-700">Custodian</span>
          <input
            name="custodian"
            defaultValue={custodian}
            placeholder="tech-jane"
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="w-full rounded-lg bg-gray-900 px-3 py-2 text-sm font-semibold text-white hover:bg-gray-700"
          >
            Apply filters
          </button>
          <Link
            href="/manager"
            className="rounded-lg border px-3 py-2 text-sm font-semibold text-gray-700"
          >
            Clear
          </Link>
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <h2 className="text-lg font-semibold">Assets</h2>
            <p className="text-sm text-gray-500">
              Showing the first {visibleAssets.length} matching assets.
            </p>
          </div>
        </div>

        {visibleAssets.length === 0 ? (
          <div className="p-8 text-center">
            <h3 className="text-lg font-semibold">No assets match these filters.</h3>
            <p className="mt-2 text-sm text-gray-500">
              Clear one filter or open reconciliation if you are looking for a drift
              issue.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Asset</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Custodian</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {visibleAssets.map((asset) => (
                  <tr key={asset.asset_tag} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold">{asset.asset_tag}</div>
                      <div className="text-xs text-gray-500">{asset.model}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={[
                          "inline-flex rounded-full px-2 py-1 text-xs font-semibold ring-1",
                          stateBadgeClass(asset.state),
                        ].join(" ")}
                      >
                        {asset.state}
                      </span>
                    </td>
                    <td className="max-w-sm px-4 py-3 text-gray-700">
                      {formatLocation(asset) || "No location"}
                    </td>
                    <td className="px-4 py-3">{asset.custodian}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(asset.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/manager/assets/${asset.asset_tag}`}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        View log
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}