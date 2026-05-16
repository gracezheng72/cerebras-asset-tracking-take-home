import { NextResponse } from "next/server";
import { api } from "../../../lib/api-client";
import type { Asset, FacilitiesRecord, FinanceRecord } from "../../../lib/types";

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

function formatOpsLocation(asset: Asset): string {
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

function expectedRackLocation(asset: Asset): string | null {
  if (asset.state !== "in_service") return null;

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

function addItem(
  items: ReconcileItem[],
  asset: Asset,
  facilities: FacilitiesRecord | undefined,
  finance: FinanceRecord | undefined,
  item: Pick<
    ReconcileItem,
    "severity" | "category" | "title" | "manager_summary"
  >,
) {
  items.push({
    asset_tag: asset.asset_tag,
    ...item,
    operations: {
      state: asset.state,
      location: formatOpsLocation(asset),
      custodian: asset.custodian,
    },
    facilities: {
      rack_location: facilities?.rack_location ?? null,
      last_observed: facilities?.last_observed ?? null,
    },
    finance: {
      status: finance?.status ?? null,
      site: finance?.site ?? null,
      capitalized_on: finance?.capitalized_on ?? null,
      book_value_usd: finance?.book_value_usd ?? null,
    },
  });
}

function severityRank(severity: Severity): number {
  if (severity === "critical") return 0;
  if (severity === "action") return 1;
  if (severity === "watch") return 2;
  return 3;
}

export async function GET() {
  const [assets, facilitiesRecords, financeRecords] = await Promise.all([
    api.assets.list(),
    api.mock.facilities(),
    api.mock.finance(),
  ]);

  const facilitiesByTag = new Map(
    facilitiesRecords.map((record) => [record.tagged_id, record]),
  );
  const financeByTag = new Map(
    financeRecords.map((record) => [record.tag, record]),
  );

  const items: ReconcileItem[] = [];

  for (const asset of assets) {
    const facilities = facilitiesByTag.get(asset.asset_tag);
    const finance = financeByTag.get(asset.asset_tag);
    const expectedRack = expectedRackLocation(asset);

    if (asset.state === "in_service") {
      if (!facilities) {
        addItem(items, asset, facilities, finance, {
          severity: "critical",
          category: "Missing facilities rack",
          title: "In-service asset is missing from facilities.",
          manager_summary:
            "Operations says this asset is deployed, but facilities has no rack record. Confirm the physical rack location.",
        });
      } else if (expectedRack && facilities.rack_location !== expectedRack) {
        addItem(items, asset, facilities, finance, {
          severity: "action",
          category: "Rack mismatch",
          title: "Operations and facilities disagree on rack location.",
          manager_summary:
            "The asset is in service, but the rack shown by facilities does not match operations. Ask a tech to verify the rack barcode.",
        });
      }

      if (!finance) {
        addItem(items, asset, facilities, finance, {
          severity: "action",
          category: "Missing finance record",
          title: "In-service asset is missing from finance.",
          manager_summary:
            "Operations says this asset is active, but finance has no equipment record. Check capitalization workflow.",
        });
      } else if (finance.status !== "capitalized") {
        addItem(items, asset, facilities, finance, {
          severity: "action",
          category: "Capitalization mismatch",
          title: "In-service asset is not capitalized in finance.",
          manager_summary:
            "A deployed asset should normally be capitalized. Review the finance status before close.",
        });
      }

      if (finance && finance.site !== asset.location.site) {
        addItem(items, asset, facilities, finance, {
          severity: "watch",
          category: "Finance site mismatch",
          title: "Finance site differs from operations site.",
          manager_summary:
            "Finance only tracks building-level location, but the building should still match operations.",
        });
      }
    }

    if (asset.state === "stored" || asset.state === "received") {
      if (facilities?.rack_location) {
        addItem(items, asset, facilities, finance, {
          severity: "action",
          category: "Unexpected rack assignment",
          title: "Non-deployed asset still appears racked in facilities.",
          manager_summary:
            "This asset is not in service, so facilities should not show an active rack assignment.",
        });
      }

      if (finance?.status === "capitalized") {
        addItem(items, asset, facilities, finance, {
          severity: "watch",
          category: "Early capitalization",
          title: "Asset is capitalized before entering service.",
          manager_summary:
            "This may be intentional, but the asset has not been deployed according to operations.",
        });
      }
    }

    if (asset.state === "disposed" || asset.state === "rma_pending") {
      if (facilities?.rack_location) {
        addItem(items, asset, facilities, finance, {
          severity: "critical",
          category: "Retired asset still racked",
          title: "Disposed or RMA asset still appears in facilities.",
          manager_summary:
            "This asset should not look physically available for normal use. Confirm it was removed from the rack.",
        });
      }

      if (finance && finance.status !== "retired" && asset.state === "disposed") {
        addItem(items, asset, facilities, finance, {
          severity: "action",
          category: "Retirement mismatch",
          title: "Disposed asset is not retired in finance.",
          manager_summary:
            "Operations says this asset is disposed, but finance has not marked it retired.",
        });
      }
    }
  }

  items.sort((a, b) => {
    const severityDiff = severityRank(a.severity) - severityRank(b.severity);
    if (severityDiff !== 0) return severityDiff;
    return a.asset_tag.localeCompare(b.asset_tag);
  });

  const summary = {
    total_assets: assets.length,
    total_findings: items.length,
    critical: items.filter((item) => item.severity === "critical").length,
    action: items.filter((item) => item.severity === "action").length,
    watch: items.filter((item) => item.severity === "watch").length,
    expected: items.filter((item) => item.severity === "expected").length,
  };

  return NextResponse.json({
    generated_at: new Date().toISOString(),
    summary,
    items,
  });
}