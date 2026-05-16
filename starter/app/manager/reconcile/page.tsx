import Link from "next/link";

type Severity = "critical" | "action" | "watch" | "expected";

type ReconcileItem = {
  asset_tag: string;
  title: string;
  severity: Severity;
  category: string;
  manager_summary: string;
  operations: {
    state: string;
    location: string;
    custodian: string;
  };
  facilities: {
    rack_location: string | null;
    last_observed: string | null;
  };
  finance: {
    status: string | null;
    site: string | null;
    capitalized_on: string | null;
    book_value_usd: number | null;
  };
};

type ReconcileReport = {
  generated_at: string;
  summary: {
    total_assets: number;
    total_findings: number;
    critical: number;
    action: number;
    watch: number;
    expected: number;
  };
  items: ReconcileItem[];
};

async function getReport(): Promise<ReconcileReport> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const response = await fetch(`${baseUrl}/api/reconcile`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to load reconciliation report.");
  }

  return response.json();
}

function severityClass(severity: Severity): string {
  if (severity === "critical") return "bg-red-50 text-red-700 ring-red-200";
  if (severity === "action") return "bg-amber-50 text-amber-800 ring-amber-200";
  if (severity === "watch") return "bg-blue-50 text-blue-700 ring-blue-200";
  return "bg-gray-50 text-gray-700 ring-gray-200";
}

function severityLabel(severity: Severity): string {
  if (severity === "critical") return "Critical";
  if (severity === "action") return "Action";
  if (severity === "watch") return "Watch";
  return "Expected";
}

function formatMoney(value: number | null): string {
  if (value === null) return "None";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function ManagerReconcilePage() {
  const report = await getReport();
  const visibleItems = report.items.slice(0, 80);

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4">
      <section className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <Link href="/manager" className="text-sm font-semibold text-blue-700">
            ← Back to asset dashboard
          </Link>
          <p className="mt-4 text-sm font-medium text-gray-500">Manager report</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            Three-way reconciliation
          </h1>
          <p className="mt-2 max-w-3xl text-gray-600">
            This report compares operations, facilities, and finance. It does not
            treat every difference as a bug; findings are ranked by whether a
            manager should act now, watch, or treat the difference as expected.
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Generated {new Date(report.generated_at).toLocaleString()}
          </p>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-5">
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Assets checked</p>
          <p className="mt-1 text-3xl font-bold">{report.summary.total_assets}</p>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Total findings</p>
          <p className="mt-1 text-3xl font-bold">
            {report.summary.total_findings}
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Critical</p>
          <p className="mt-1 text-3xl font-bold text-red-700">
            {report.summary.critical}
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Action</p>
          <p className="mt-1 text-3xl font-bold text-amber-700">
            {report.summary.action}
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-500">Watch</p>
          <p className="mt-1 text-3xl font-bold text-blue-700">
            {report.summary.watch}
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
        <h2 className="font-semibold">How to read this report</h2>
        <p className="mt-1">
          Critical means the asset may physically appear available when it should
          not. Action means a system needs correction. Watch means the difference
          may be explainable but should be checked during routine review.
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-lg font-semibold">Findings</h2>
          <p className="text-sm text-gray-500">
            Showing the first {visibleItems.length} findings, sorted by severity.
          </p>
        </div>

        {visibleItems.length === 0 ? (
          <div className="p-8 text-center">
            <h3 className="text-lg font-semibold">No reconciliation findings.</h3>
            <p className="mt-2 text-sm text-gray-500">
              Operations, facilities, and finance are aligned for the checked
              assets.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {visibleItems.map((item) => (
              <article key={`${item.asset_tag}-${item.category}`} className="p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/manager/assets/${item.asset_tag}`}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {item.asset_tag}
                      </Link>

                      <span
                        className={[
                          "inline-flex rounded-full px-2 py-1 text-xs font-semibold ring-1",
                          severityClass(item.severity),
                        ].join(" ")}
                      >
                        {severityLabel(item.severity)}
                      </span>

                      <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">
                        {item.category}
                      </span>
                    </div>

                    <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
                    <p className="mt-1 max-w-3xl text-sm text-gray-600">
                      {item.manager_summary}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
                  <div className="rounded-xl bg-gray-50 p-3">
                    <h4 className="font-semibold text-gray-700">Operations</h4>
                    <dl className="mt-2 space-y-1">
                      <div>
                        <dt className="text-gray-500">State</dt>
                        <dd className="font-medium">{item.operations.state}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Location</dt>
                        <dd>{item.operations.location || "None"}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Custodian</dt>
                        <dd>{item.operations.custodian}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-3">
                    <h4 className="font-semibold text-gray-700">Facilities</h4>
                    <dl className="mt-2 space-y-1">
                      <div>
                        <dt className="text-gray-500">Rack location</dt>
                        <dd>{item.facilities.rack_location ?? "None"}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Last observed</dt>
                        <dd>
                          {item.facilities.last_observed
                            ? new Date(
                                item.facilities.last_observed,
                              ).toLocaleString()
                            : "None"}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl bg-gray-50 p-3">
                    <h4 className="font-semibold text-gray-700">Finance</h4>
                    <dl className="mt-2 space-y-1">
                      <div>
                        <dt className="text-gray-500">Status</dt>
                        <dd>{item.finance.status ?? "None"}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Site</dt>
                        <dd>{item.finance.site ?? "None"}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Book value</dt>
                        <dd>{formatMoney(item.finance.book_value_usd)}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500">Capitalized on</dt>
                        <dd>{item.finance.capitalized_on ?? "None"}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}