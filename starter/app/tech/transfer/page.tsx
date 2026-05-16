"use client";

import { useState } from "react";
import { ScanInput } from "../../../components/ScanInput";
import { api, ApiError } from "../../../lib/api-client";
import type { Asset } from "../../../lib/types";

type Step = "asset" | "badge";

type Status =
  | { kind: "idle"; message: string }
  | { kind: "loading"; message: string }
  | { kind: "success"; message: string; asset?: Asset }
  | { kind: "error"; message: string };

const CURRENT_USER_ID = "tech-jane";

const KNOWN_BADGES = new Set([
  "tech-mike",
  "tech-jane",
  "manager-paul",
  "manager-amy",
  "facilities-sam",
]);

function getFriendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "unknown_asset") {
      return "I could not find that asset tag. Check the barcode and try again.";
    }

    if (error.code === "invalid_transition") {
      return "This asset cannot be transferred from its current state. Disposed or unreceived assets need manager review.";
    }

    if (error.code === "same_custodian") {
      return "This asset is already assigned to that person. Scan a different receiving badge.";
    }

    return error.message;
  }

  return "Something went wrong while transferring custody. Please try again.";
}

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

function normalizeAssetTag(rawValue: string): string {
  const match = rawValue.toUpperCase().match(/C\d{7}/);
  return match ? match[0] : rawValue.trim().toUpperCase();
}

function normalizeBadge(rawValue: string): string {
  return rawValue.trim().toLowerCase();
}

export default function TechTransferPage() {
  const [step, setStep] = useState<Step>("asset");
  const [assetTag, setAssetTag] = useState("");
  const [status, setStatus] = useState<Status>({
    kind: "idle",
    message: "Scan the asset tag first.",
  });

  function handleAssetScan(rawValue: string) {
    const nextAssetTag = normalizeAssetTag(rawValue);

    if (!nextAssetTag) return;

    setAssetTag(nextAssetTag);
    setStep("badge");
    setStatus({
      kind: "idle",
      message: `Asset ${nextAssetTag} selected. Now scan the receiving person's badge.`,
    });
  }

  async function handleBadgeScan(rawValue: string) {
    const toCustodian = normalizeBadge(rawValue);

    if (!assetTag) {
      setStep("asset");
      setStatus({
        kind: "error",
        message: "Scan an asset before scanning a receiving badge.",
      });
      return;
    }

    if (!toCustodian) return;

    if (!KNOWN_BADGES.has(toCustodian)) {
      setStatus({
        kind: "error",
        message:
          "Unknown badge. Try tech-mike, manager-paul, manager-amy, or facilities-sam.",
      });
      return;
    }

    setStatus({
      kind: "loading",
      message: `Transferring ${assetTag} to ${toCustodian}…`,
    });

    try {
      const asset = await api.scans.transfer({
        asset_tag: assetTag,
        to_custodian: toCustodian,
        user_id: CURRENT_USER_ID,
        scan_payload: `${assetTag}|${toCustodian}`,
      });

      setStatus({
        kind: "success",
        asset,
        message: `${asset.asset_tag} custody transferred to ${asset.custodian}. State stayed ${asset.state}.`,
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
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Transfer custody</h1>
        <p className="mt-2 text-gray-600">
          Scan the asset, then scan the receiving person's badge. The asset state
          does not change; only the custodian changes.
        </p>
      </section>

      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-gray-500">Current step</p>
            <p className="text-lg font-semibold">
              {step === "asset" ? "1. Scan asset" : "2. Scan receiving badge"}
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
            placeholder="Example: C0001600"
            onScan={handleAssetScan}
            disabled={status.kind === "loading"}
          />
        ) : (
          <ScanInput
            label="Receiving badge"
            placeholder="Example: tech-mike"
            onScan={handleBadgeScan}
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
          <p className="mt-2 text-gray-500">
            From custodian is automatic: <strong>{CURRENT_USER_ID}</strong>
          </p>
        </section>
      ) : null}

      {status.kind === "success" && status.asset ? (
        <section className="rounded-2xl border bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">Last transferred asset</h2>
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
              <dt className="text-gray-500">New custodian</dt>
              <dd className="font-medium">{status.asset.custodian}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Location</dt>
              <dd className="font-medium">{formatLocation(status.asset)}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <h2 className="font-semibold">Test flow</h2>
        <p className="mt-1">
          Try asset <code>C0001600</code>, then badge <code>tech-mike</code>.
          You can also try <code>manager-paul</code>. Disposed assets should show
          a clear error.
        </p>
      </section>
    </main>
  );
}