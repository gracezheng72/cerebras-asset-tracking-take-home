"use client";

import { useState } from "react";
import { ScanInput } from "../../../components/ScanInput";
import { api, ApiError } from "../../../lib/api-client";
import type { Asset } from "../../../lib/types";

type Status =
  | { kind: "idle"; message: string }
  | { kind: "loading"; message: string }
  | { kind: "success"; message: string; asset?: Asset }
  | { kind: "error"; message: string };

const RECEIVING_LOCATION = {
  site: "Lab-Building-A",
  room: "Receiving",
  row: null,
  rack: "DOCK-1",
  ru: null,
};

function getFriendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "invalid_tag_format") {
      return "That barcode does not look like an asset tag. Expected something like C0001582.";
    }

    if (error.code === "and_match_failed") {
      return "This tag already exists, but the serial number does not match. Stop and ask a manager before receiving it.";
    }

    return error.message;
  }

  return "Something went wrong while receiving this asset. Please try again.";
}

export default function TechReceivePage() {
  const [status, setStatus] = useState<Status>({
    kind: "idle",
    message: "Scan or type an incoming asset tag.",
  });

  async function handleScan(rawValue: string) {
    const assetTag = rawValue.trim().toUpperCase();

    if (!assetTag) return;

    setStatus({
      kind: "loading",
      message: `Receiving ${assetTag}…`,
    });

    try {
      const asset = await api.scans.receive({
        asset_tag: assetTag,
        serial: `SN-${assetTag}`,
        model: "Field Intake Asset",
        manufacturer: "Unknown",
        asset_class: "instrument",
        location: RECEIVING_LOCATION,
        user_id: "tech-jane",
        scan_payload: assetTag,
      });

      const isDuplicate = asset.state === "received";

      setStatus({
        kind: "success",
        asset,
        message: isDuplicate
          ? `${asset.asset_tag} is already received. No duplicate record was created.`
          : `${asset.asset_tag} received and ready for storage or deployment.`,
      });
    } catch (error) {
      setStatus({
        kind: "error",
        message: getFriendlyError(error),
      });
    }
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col gap-6 p-4">
      <section>
        <p className="text-sm font-medium text-gray-500">Technician workflow</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Receive asset</h1>
        <p className="mt-2 text-gray-600">
          Scan an incoming asset at the dock. The field stays focused so a handheld
          scanner can type the tag and press Enter.
        </p>
      </section>

      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <ScanInput
          label="Asset barcode"
          placeholder="Example: C0001582"
          onScan={handleScan}
          disabled={status.kind === "loading"}
        />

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

      {status.kind === "success" && status.asset ? (
        <section className="rounded-2xl border bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">Last received asset</h2>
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
              <dd className="font-medium">
                {status.asset.location.site} / {status.asset.location.room} /{" "}
                {status.asset.location.rack}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Custodian</dt>
              <dd className="font-medium">{status.asset.custodian}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <h2 className="font-semibold">Test tags</h2>
        <p className="mt-1">
          Try <code>C0001582</code> for an existing received asset, or scan a new
          tag like <code>C9990001</code>. Try <code>C0001595</code> as a disposed
          edge case.
        </p>
      </section>
    </main>
  );
}