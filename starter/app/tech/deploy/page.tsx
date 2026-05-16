"use client";

import { useState } from "react";
import { ScanInput } from "../../../components/ScanInput";
import { api, ApiError } from "../../../lib/api-client";
import type { Asset, Location } from "../../../lib/types";

type Step = "asset" | "location";

type Status =
  | { kind: "idle"; message: string }
  | { kind: "loading"; message: string }
  | { kind: "success"; message: string; asset?: Asset }
  | { kind: "error"; message: string };

const DEPLOY_LOCATIONS: Record<string, Location> = {
  "RACK-A1": {
    site: "Lab-Building-A",
    room: "Bay-1",
    row: "Aisle-1",
    rack: "R-01",
    ru: "U01",
  },
  "RACK-B2": {
    site: "Lab-Building-B",
    room: "Bay-2",
    row: "Aisle-2",
    rack: "R-02",
    ru: "U04",
  },
  "RACK-C3": {
    site: "Lab-Building-C",
    room: "Bay-3",
    row: "Aisle-3",
    rack: "R-03",
    ru: "U07",
  },
};

function getFriendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "unknown_asset") {
      return "I could not find that asset tag. Receive it first before deploying it.";
    }

    if (error.code === "invalid_transition") {
      return "This asset cannot be deployed from its current state. It must be received or stored first.";
    }

    if (error.code === "incomplete_deploy_location") {
      return "That location is missing rack details. Scan a rack barcode that includes site, room, rack, and RU.";
    }

    return error.message;
  }

  return "Something went wrong while deploying this asset. Please try again.";
}

function formatLocation(location: Location): string {
  return [location.site, location.room, location.row, location.rack, location.ru]
    .filter(Boolean)
    .join(" / ");
}

function toRackLocation(location: Location): string {
  return [location.site, location.room, location.row, location.rack, location.ru]
    .filter(Boolean)
    .join(" / ");
}

export default function TechDeployPage() {
  const [step, setStep] = useState<Step>("asset");
  const [assetTag, setAssetTag] = useState("");
  const [status, setStatus] = useState<Status>({
    kind: "idle",
    message: "Scan the asset tag first.",
  });

  function handleAssetScan(rawValue: string) {
    const nextAssetTag = rawValue.trim().toUpperCase();

    if (!nextAssetTag) return;

    setAssetTag(nextAssetTag);
    setStep("location");
    setStatus({
      kind: "idle",
      message: `Asset ${nextAssetTag} selected. Now scan a deployment rack.`,
    });
  }

  async function handleLocationScan(rawValue: string) {
    const locationCode = rawValue.trim().toUpperCase();
    const location = DEPLOY_LOCATIONS[locationCode];

    if (!assetTag) {
      setStep("asset");
      setStatus({
        kind: "error",
        message: "Scan an asset before scanning a deployment rack.",
      });
      return;
    }

    if (!location) {
      setStatus({
        kind: "error",
        message: "Unknown rack barcode. Try RACK-A1, RACK-B2, or RACK-C3.",
      });
      return;
    }

    setStatus({
      kind: "loading",
      message: `Deploying ${assetTag} to ${locationCode}…`,
    });

    try {
      const asset = await api.scans.deploy({
        asset_tag: assetTag,
        location,
        user_id: "tech-jane",
        scan_payload: `${assetTag}|${locationCode}`,
      });

      await api.mock.updateFacilities({
        tagged_id: asset.asset_tag,
        rack_location: toRackLocation(asset.location),
      });

      await api.mock.updateFinance({
        tag: asset.asset_tag,
        site: asset.location.site,
        status: "capitalized",
        capitalized_on: new Date().toISOString().slice(0, 10),
      });

      setStatus({
        kind: "success",
        asset,
        message: `${asset.asset_tag} deployed to ${formatLocation(asset.location)}. Facilities and finance were updated.`,
      });

      setAssetTag("");
      setStep("asset");
    } catch (error) {
      setStatus({
        kind: "error",
        message: getFriendlyError(error),
      });
    }
  }

  function resetFlow() {
    setAssetTag("");
    setStep("asset");
    setStatus({
      kind: "idle",
      message: "Scan the asset tag first.",
    });
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col gap-6 p-4">
      <section>
        <p className="text-sm font-medium text-gray-500">Technician workflow</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Deploy asset</h1>
        <p className="mt-2 text-gray-600">
          Scan an asset, then scan the rack where it enters service. A successful
          deployment updates operations, facilities, and finance.
        </p>
      </section>

      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-gray-500">Current step</p>
            <p className="text-lg font-semibold">
              {step === "asset" ? "1. Scan asset" : "2. Scan rack location"}
            </p>
          </div>

          <button
            type="button"
            onClick={resetFlow}
            className="rounded-lg border px-3 py-2 text-sm font-medium text-gray-700"
          >
            Reset
          </button>
        </div>

        {step === "asset" ? (
          <ScanInput
            label="Asset barcode"
            placeholder="Example: C0001570"
            onScan={handleAssetScan}
            disabled={status.kind === "loading"}
          />
        ) : (
          <ScanInput
            label="Rack barcode"
            placeholder="Example: RACK-A1"
            onScan={handleLocationScan}
            disabled={status.kind === "loading"}
          />
        )}

        <div
          className={[
            "mt-4 rounded-xl border p-4 text-sm",
            status.kind === "success"
              ? "border-green-200 bg-green-50 text-green-900"
              : status.kind === "error"
                ? "border-red-200 bg-red-50 text-red-900"
                : status.kind === "loading"
                  ? "border-blue-200 bg-blue-50 text-blue-900"
                  : "border-gray-200 bg-gray-50 text-gray-700",
          ].join(" ")}
        >
          {status.message}
        </div>
      </section>

      {assetTag ? (
        <section className="rounded-2xl border bg-white p-4 text-sm shadow-sm">
          <p className="text-gray-500">Selected asset</p>
          <p className="mt-1 text-xl font-semibold">{assetTag}</p>
        </section>
      ) : null}

      {status.kind === "success" && status.asset ? (
        <section className="rounded-2xl border bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">Last deployed asset</h2>
          <dl className="mt-3 grid grid-cols-1 gap-3 text-sm">
            <div>
              <dt className="text-gray-500">Asset tag</dt>
              <dd className="font-medium">{status.asset.asset_tag}</dd>
            </div>
            <div>
              <dt className="text-gray-500">State</dt>
              <dd className="font-medium">{status.asset.state}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Location</dt>
              <dd className="font-medium">{formatLocation(status.asset.location)}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <h2 className="font-semibold">Test flow</h2>
        <p className="mt-1">
          Try stored asset <code>C0001570</code>, then rack <code>RACK-A1</code>.
          You can also try received asset <code>C0001583</code>. Disposed assets
          should show a clear error.
        </p>
      </section>
    </main>
  );
}