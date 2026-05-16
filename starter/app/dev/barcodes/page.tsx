"use client";

import { QRCodeSVG } from "qrcode.react";

type BarcodeItem = {
  label: string;
  value: string;
  note: string;
};

const assetCodes: BarcodeItem[] = [
  {
    label: "Received asset",
    value: "C0001583",
    note: "Use for store or deploy flow.",
  },
  {
    label: "Stored asset",
    value: "C0001571",
    note: "Use for deploy flow.",
  },
  {
    label: "In-service asset",
    value: "C0001601",
    note: "Use for transfer or store-from-rack flow.",
  },
  {
    label: "Disposed edge case",
    value: "C0001595",
    note: "Should produce a clear error in scan flows.",
  },
];

const storageCodes: BarcodeItem[] = [
  {
    label: "Storage shelf A",
    value: "STORAGE-A1",
    note: "Lab-Building-A / Storage-1 / SHELF-1",
  },
  {
    label: "Storage shelf B",
    value: "STORAGE-B2",
    note: "Lab-Building-B / Storage-2 / SHELF-2",
  },
  {
    label: "Storage shelf C",
    value: "STORAGE-C3",
    note: "Lab-Building-C / Storage-3 / SHELF-3",
  },
];

const rackCodes: BarcodeItem[] = [
  {
    label: "Rack A1",
    value: "RACK-A1",
    note: "Lab-Building-A / Bay-1 / Aisle-1 / R-01 / U01",
  },
  {
    label: "Rack B2",
    value: "RACK-B2",
    note: "Lab-Building-B / Bay-2 / Aisle-2 / R-02 / U04",
  },
  {
    label: "Rack C3",
    value: "RACK-C3",
    note: "Lab-Building-C / Bay-3 / Aisle-3 / R-03 / U07",
  },
];

const badgeCodes: BarcodeItem[] = [
  {
    label: "Receiving tech",
    value: "tech-mike",
    note: "Use as receiving party in transfer flow.",
  },
  {
    label: "Manager",
    value: "manager-paul",
    note: "Use as receiving party in transfer flow.",
  },
  {
    label: "Facilities",
    value: "facilities-sam",
    note: "Use as receiving party in transfer flow.",
  },
];

function BarcodeCard({ item }: { item: BarcodeItem }) {
  return (
    <article className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex flex-col items-start gap-4 sm:flex-row">
        <div className="rounded-xl border bg-white p-3">
          <QRCodeSVG value={item.value} size={128} includeMargin />
        </div>

        <div>
          <p className="text-sm font-medium text-gray-500">{item.label}</p>
          <p className="mt-1 font-mono text-2xl font-bold">{item.value}</p>
          <p className="mt-2 text-sm text-gray-600">{item.note}</p>
        </div>
      </div>
    </article>
  );
}

function BarcodeSection({
  title,
  description,
  items,
}: {
  title: string;
  description: string;
  items: BarcodeItem[];
}) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-gray-600">{description}</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item) => (
          <BarcodeCard key={item.value} item={item} />
        ))}
      </div>
    </section>
  );
}

export default function DevBarcodesPage() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 p-4">
      <section>
        <p className="text-sm font-medium text-gray-500">Developer test tools</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">
          Scannable test barcodes
        </h1>
        <p className="mt-2 max-w-3xl text-gray-600">
          These QR codes use real seeded asset tags and the same location or badge
          values accepted by the technician scan flows. They let reviewers test the
          app without guessing IDs.
        </p>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <h2 className="font-semibold">How to test</h2>
        <p className="mt-1">
          Open this page on one device, then open a tech workflow on another device
          with camera scanning or type the value printed beside the QR code. A
          USB/Bluetooth scanner behaves like keyboard input, so the printed value is
          also the manual fallback.
        </p>
      </section>

      <BarcodeSection
        title="Asset tags"
        description="Use these as the first scan in receive, store, deploy, or transfer workflows."
        items={assetCodes}
      />

      <BarcodeSection
        title="Storage locations"
        description="Use these as the second scan in the store workflow."
        items={storageCodes}
      />

      <BarcodeSection
        title="Deployment racks"
        description="Use these as the second scan in the deploy workflow."
        items={rackCodes}
      />

      <BarcodeSection
        title="Receiving badges"
        description="Use these as the second scan in the transfer workflow."
        items={badgeCodes}
      />
    </main>
  );
}