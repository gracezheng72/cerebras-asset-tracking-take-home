# Asset tracking — challenge starter

Welcome. **Read [`../docs/CHALLENGE.md`](../docs/CHALLENGE.md) first** — it explains what you're building. If you want more narrative on *why* this kind of system exists, [`../docs/CONTEXT.md`](../docs/CONTEXT.md) is optional background.

This README is operational: how to install, run, and deploy.

## One-click deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FREPLACE_WITH_YOUR_REPO%2Fasset-tracking-challenge%2Ftree%2Fmain%2Fstarter&env=API_BASE_URL,API_TOKEN&envDescription=Provided%20with%20your%20challenge%20brief)

(If you're forking and submitting, update the URL above to point at your fork.)

## Quick start

```bash
# From the monorepo root
pnpm install
pnpm dev
# API on :8080, starter on :3000
```

Or from this directory:

```bash
pnpm install      # if you haven't from the root
cp .env.example .env
# Edit .env with the API URL and token from your challenge email
pnpm dev
```

Open http://localhost:3000.

The starter expects the upstream API at `API_BASE_URL` (default `http://localhost:8080/v1`). Browser requests go through a same-origin proxy at `/api/upstream/*` — the proxy attaches the bearer token server-side, so `API_TOKEN` never reaches the client.

## What's prebuilt

| File | What |
|---|---|
| `lib/api-client.ts` | Typed wrapper around every `/v1/*` endpoint. In the browser it talks to `/api/upstream`; on the server it goes directly to `API_BASE_URL`. Throws `ApiError` with the structured error payload. |
| `lib/types.ts` | TypeScript mirror of the API schemas. |
| `lib/auth.ts` | Cookie-based role switcher between `tech-jane` and `manager-paul`. |
| `components/ScanInput.tsx` | Auto-focus, Enter-to-submit, glove-sized input. Use it or replace it. |
| `components/RoleSwitcher.tsx` | Header button to swap roles. |
| `app/api/upstream/[...path]/route.ts` | Same-origin proxy that adds the bearer token. Don't modify unless you have a reason. |
| `app/page.tsx` | Landing page. |
| `docs/api-reference.md` | API contract. |
| `docs/tips.md` | Notes you'll want to read before coding. |
| `docs/happy-path.md` | 10-step smoke test. Run before submitting. |

## What you'll build

These files are stubs you'll replace. Read [`../docs/CHALLENGE.md`](../docs/CHALLENGE.md) for the requirements behind each.

**Tech (mobile-first scan workflows):**

| File | Build |
|---|---|
| `app/tech/receive/page.tsx` | The dock-side receive scan. New tag → create. Duplicate tag + matching serial → idempotent. Duplicate tag + different serial → loud error. |
| `app/tech/store/page.tsx` | Asset scan → storage location scan → commit. |
| `app/tech/deploy/page.tsx` | Asset scan → deploy location scan (must include rack + ru) → commit. Should also write back to facilities + finance. |
| `app/tech/transfer/page.tsx` | Asset scan → receiving party's badge scan → custodian changes; state doesn't. |
| `app/tech/page.tsx` | Optional tech landing page. |

**Manager (desktop):**

| File | Build |
|---|---|
| `app/manager/page.tsx` | Asset list. Filter by state / site / custodian. Links to detail. |
| `app/manager/assets/[tag]/page.tsx` | Asset detail. Current state + event history. |
| `app/manager/reconcile/page.tsx` | Renders the reconciliation report from the route handler below. |
| `app/api/reconcile/route.ts` | **Server-side join.** Pulls ops, facilities, and finance. Classifies. Returns a structured report. Currently returns 501. |

**Barcode tooling (your call where it lives):**

A way to produce scannable barcodes for a handful of asset tags (pick interesting ones) + a handful of locations. Could be `app/dev/barcodes/page.tsx`, a printable PDF, a script under `scripts/`, whatever fits.

**Your README:**

A `README.md` at the root of your fork. Include:

- A **"Three calls I nearly made the other way"** section.
- Anything in the brief or starter you'd push back on — bugs, typos, confusing claims. Pushback is a positive signal.
- How to run your app locally and what env vars it needs.

## Implementation summary

I built a focused MVP for the asset tracking workflow with two user groups:

- Technicians can receive, store, deploy, and transfer assets through scan-first workflows under `/tech`.
- Managers can review assets, inspect asset event history, and run a three-way reconciliation report under `/manager`.
- A developer barcode page is available at `/dev/barcodes` so reviewers can test the scan flows with real seeded asset tags, storage locations, rack locations, and badge values.

The scan flows use the provided `ScanInput` pattern so a USB/Bluetooth scanner can act like keyboard input. Each flow also supports manual entry as a fallback.

## Built pages

### Technician workflows

- `/tech/receive` — receive an incoming asset at the dock.
- `/tech/store` — scan an asset, then scan a storage shelf.
- `/tech/deploy` — scan an asset, then scan a rack location. A successful deploy also writes back to facilities and finance.
- `/tech/transfer` — scan an asset, then scan the receiving user's badge. This changes custodian only; asset state stays the same.

### Manager workflows

- `/manager` — asset dashboard with state, site, and custodian filters.
- `/manager/assets/[tag]` — asset detail page with current state, location, custodian, and event history.
- `/manager/reconcile` — manager-facing reconciliation report.
- `/api/reconcile` — server-side route that pulls operations, facilities, and finance data, joins them, and returns categorized findings.
- `/dev/barcodes` — scannable QR codes for reviewer testing.

## Reconciliation categories

The reconciliation route does not treat every difference as the same kind of problem. It groups findings into manager-readable categories such as:

- Missing facilities rack
- Rack mismatch
- Missing finance record
- Capitalization mismatch
- Finance site mismatch
- Unexpected rack assignment
- Early capitalization
- Retired asset still racked
- Retirement mismatch

Findings are ranked by severity:

- `critical` — likely physical or operational risk.
- `action` — a system should be corrected.
- `watch` — the difference may be explainable but should be reviewed.
- `expected` — reserved for differences that are intentionally not problems.

## Three calls I nearly made the other way

### 1. I nearly made the scan flows single-form pages.

I considered using one form with asset, location, and badge fields visible at the same time. I chose a step-by-step scan flow instead because the technician context is high-friction: gloves, handheld scanner, dock bay, and possible mistakes under time pressure. Showing only the next required scan keeps the hot path clear and makes recovery easier.

### 2. I nearly put facilities and finance writes directly in the client.

For deploy and de-rack behavior, I considered calling the mock facilities and finance endpoints directly from the browser after a successful scan. I kept the API-token pattern server-side and used the provided API client/proxy structure instead. This keeps the bearer token out of the browser and matches the same security reasoning as the reconciliation route.

### 3. I nearly made reconciliation a raw diff table.

A raw diff table would have been faster to build, but it would not help a manager decide what to do first. I chose manager-facing categories and severity ranking instead. For example, a disposed asset still showing as racked is more urgent than a finance site mismatch, even though both are technically differences.

## Microcopy callout

One piece of microcopy I paid attention to is the deploy error:

> "That location is missing rack details. Scan a rack barcode that includes site, room, rack, and RU."

I chose this wording because it tells the technician what was wrong and what to scan next. It avoids a generic API error like `incomplete_deploy_location`, which would be technically accurate but not useful in the field.

## Pushback / notes

- The brief asks for scannable Code 128 or QR barcodes. I used QR codes because they are easy to scan with phones and simple for reviewers to test from the browser.
- The reconciliation data is intentionally noisy. I ranked findings by severity and limited the visible report to the first 80 findings so the page stays usable.
- The manager dashboard shows the first 60 matching assets instead of all rows at once. At this data size, pagination would be the next improvement.
- I did not build offline mode, hardware pairing, authentication, bulk import/export, or a full camera scanner because those were out of scope or lower priority than the core scan and reconciliation workflows.

## Local testing notes

Run from the monorepo root:

```bash
pnpm install
cp starter/.env.example starter/.env
pnpm dev
```

Then open:

```text
http://localhost:3000
```

Useful test pages:

```text
/tech/receive
/tech/store
/tech/deploy
/tech/transfer
/manager
/manager/reconcile
/dev/barcodes
```

Example test values:

```text
Received asset: C0001583
Stored asset: C0001571
In-service asset: C0001601
Disposed edge case: C0001595

Storage barcode: STORAGE-A1
Rack barcode: RACK-A1
Transfer badge: tech-mike
```

## Scripts

```bash
pnpm dev          # Next dev server
pnpm build        # Production build
pnpm start        # Run the production build
pnpm typecheck    # tsc --noEmit
pnpm test         # Vitest
pnpm lint         # next lint
```

## Environment variables

| Variable | Notes |
|---|---|
| `API_BASE_URL` | Upstream API including `/v1`, e.g. `http://localhost:8080/v1` |
| `API_TOKEN` | Server-only. Do **not** prefix with `NEXT_PUBLIC_`. Browser code hits `/api/upstream/*` instead. |

## Submitting

Fill out **https://forms.gle/6gxhe8Js98KGqSDx8** with your deployed URL, repo link, and 3–5 minute Loom. Full details in [`../docs/CHALLENGE.md`](../docs/CHALLENGE.md).
