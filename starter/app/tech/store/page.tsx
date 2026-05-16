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

const STORAGE_LOCATIONS: Record<string, Location> = {
  "STORAGE-A1": {
    site: "Lab-Building-A",
    room: "Storage-1",
    row: null,
    rack: "SHELF-1",
    ru: null,
  },
  "STORAGE-B2": {
    site: "Lab-Building-B",
    room: "Storage-2",
    row: null,
    rack: "SHELF-2",
    ru: null,
  },
  "STORAGE-C3": {
    site: "Lab-Building-C",
    room: "Storage-3",
    row: null,
    rack: "SHELF-3",
    ru: null,
  },
};

function getFriendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "unknown_asset") {
      return "I could not find that asset tag. Receive the asset first, then store it.";
    }

    if (error.code === "invalid_transition") {
      return "This asset cannot be moved to storage from its current state. Check the manager view before moving it.";
    }

    if (error.code === "invalid_location") {
      return "That storage location is not valid. Scan a storage shelf barcode like STORAGE-A1.";
    }

    return error.message;
  }

  return "Something went wrong while storing this asset. Please try again.";
}

function formatLocation(location: Location): string {
  return [location.site, location.room, location.row, location.rack, location.ru]
    .filter(Boolean)
    .join(" / ");
}

export default function TechStorePage() {
  const [step, setStep] = useState<Step>("asset");
  const [assetTag, setAssetTag] = useState("");
  const [status, setStatus] = useState<Status>({
    kind: "idle",
    message: "Scan the asset tag first.",
  });

  async function handleAssetScan(rawValue: string) {
    const nextAssetTag = rawValue.trim().toUpperCase();

    if (!nextAssetTag) return;

    setAssetTag(nextAssetTag);
    setStep("location");
    setStatus({
      kind: "idle",
      message: `Asset ${nextAssetTag} selected. Now scan a storage shelf.`,
    });
  }

  async function handleLocationScan(rawValue: string) {
    const locationCode = rawValue.trim().toUpperCase();
    const location = STORAGE_LOCATIONS[locationCode];

    if (!assetTag) {
      setStep("asset");
      setStatus({
        kind: "error",
        message: "Scan an asset before scanning a storage location.",
      });
      return;
    }

    if (!location) {
      setStatus({
        kind: "error",
        message: "Unknown storage barcode. Try STORAGE-A1, STORAGE-B2, or STORAGE-C3.",
      });
      return;
    }

    setStatus({
      kind: "loading",
      message: `Moving ${assetTag} to ${locationCode}…`,
    });

    try {
      const asset = await api.scans.store({
        asset_tag: assetTag,
        location,
        user_id: "tech-jane",
        scan_payload: `${assetTag}|${locationCode}`,
      });

      if (asset.state === "stored") {
        // The challenge asks us to de-rack an asset when it is stored from in_service.
        // Calling this for already-unracked assets is safe because null removes any rack row if present.
        await api.mock.updateFacilities({
          tagged_id: asset.asset_tag,
          rack_location: null,
        });
      }

      setStatus({
        kind: "success",
        asset,
        message: `${asset.asset_tag} stored at ${formatLocation(asset.location)}.`,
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
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Store asset</h1>
        <p className="mt-2 text-gray-600">
          Scan an asset, then scan the storage shelf. The flow is split into two
          large steps so a tech can recover quickly from a wrong scan.
        </p>
      </section>

      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-gray-500">Current step</p>
            <p className="text-lg font-semibold">
              {step === "asset" ? "1. Scan asset" : "2. Scan storage location"}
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
            placeholder="Example: C0001582"
            onScan={handleAssetScan}
            disabled={status.kind === "loading"}
          />
        ) : (
          <ScanInput
            label="Storage barcode"
            placeholder="Example: STORAGE-A1"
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
          <h2 className="text-lg font-semibold">Last stored asset</h2>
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
          Try asset <code>C0001582</code>, then location <code>STORAGE-A1</code>.
          To test de-racking, try an in-service asset like <code>C0001600</code>.
        </p>
      </section>
    </main>
  );
}