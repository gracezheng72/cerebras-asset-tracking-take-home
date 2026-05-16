import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "../../../../lib/api-client";
import type { Asset, Event, Location } from "../../../../lib/types";

function formatLocation(location: Location | null): string {
  if (!location) return "None";

  return [location.site, location.room, location.row, location.rack, location.ru]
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

function eventLabel(event: Event): string {
  if (event.event_type === "receive") return "Received";
  if (event.event_type === "store") return "Stored";
  if (event.event_type === "deploy") return "Deployed";
  if (event.event_type === "transfer_custody") return "Custody transferred";
  if (event.event_type === "duplicate_receive") return "Duplicate receive";
  if (event.event_type === "rma_open") return "RMA opened";
  if (event.event_type === "rma_receive_back") return "Returned from RMA";
  if (event.event_type === "dispose") return "Disposed";
  return event.event_type;
}

function eventSummary(event: Event): string {
  if (event.event_type === "transfer_custody") {
    return `Custody action by ${event.user_id}. Scan payload: ${event.scan_payload}`;
  }

  const fromState = event.from_state ?? "none";
  return `${fromState} → ${event.to_state}`;
}

export default async function ManagerAssetDetailPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;

  try {
    const [asset, events] = await Promise.all([
      api.assets.get(tag),
      api.assets.history(tag),
    ]);

    const sortedEvents = [...events].sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    return (
      <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4">
        <section className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <Link href="/manager" className="text-sm font-semibold text-blue-700">
              ← Back to asset dashboard
            </Link>
            <p className="mt-4 text-sm font-medium text-gray-500">Asset detail</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              {asset.asset_tag}
            </h1>
            <p className="mt-2 text-gray-600">
              Current state, ownership, location, and event history for manager
              review.
            </p>
          </div>

          <span
            className={[
              "inline-flex w-fit rounded-full px-3 py-1 text-sm font-semibold ring-1",
              stateBadgeClass(asset.state),
            ].join(" ")}
          >
            {asset.state}
          </span>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Model</p>
            <p className="mt-1 text-lg font-semibold">{asset.model}</p>
            <p className="mt-1 text-sm text-gray-500">{asset.manufacturer}</p>
          </div>

          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Custodian</p>
            <p className="mt-1 text-lg font-semibold">{asset.custodian}</p>
            <p className="mt-1 text-sm text-gray-500">Current owner</p>
          </div>

          <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Last updated</p>
            <p className="mt-1 text-lg font-semibold">
              {new Date(asset.updated_at).toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-gray-500">Operations system</p>
          </div>
        </section>

        <section className="rounded-2xl border bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">Current location</h2>
          <dl className="mt-4 grid gap-3 text-sm md:grid-cols-5">
            <div>
              <dt className="text-gray-500">Site</dt>
              <dd className="font-medium">{asset.location.site}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Room</dt>
              <dd className="font-medium">{asset.location.room ?? "None"}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Row</dt>
              <dd className="font-medium">{asset.location.row ?? "None"}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Rack</dt>
              <dd className="font-medium">{asset.location.rack ?? "None"}</dd>
            </div>
            <div>
              <dt className="text-gray-500">RU</dt>
              <dd className="font-medium">{asset.location.ru ?? "None"}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border bg-white shadow-sm">
          <div className="border-b px-4 py-3">
            <h2 className="text-lg font-semibold">Event history</h2>
            <p className="text-sm text-gray-500">
              Most recent events first. This is the manager's forensic trail.
            </p>
          </div>

          {sortedEvents.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              No events recorded for this asset yet.
            </div>
          ) : (
            <ol className="divide-y">
              {sortedEvents.map((event) => (
                <li key={event.id} className="p-4">
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="font-semibold">{eventLabel(event)}</p>
                      <p className="mt-1 text-sm text-gray-600">
                        {eventSummary(event)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        By {event.user_id} · Payload: {event.scan_payload}
                      </p>
                    </div>

                    <time className="text-sm text-gray-500">
                      {new Date(event.timestamp).toLocaleString()}
                    </time>
                  </div>

                  <div className="mt-3 grid gap-3 rounded-xl bg-gray-50 p-3 text-xs md:grid-cols-2">
                    <div>
                      <p className="font-semibold text-gray-500">From location</p>
                      <p className="mt-1">{formatLocation(event.from_location)}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-500">To location</p>
                      <p className="mt-1">{formatLocation(event.to_location)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </main>
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }

    throw error;
  }
}