# Asset Tracking Challenge Submission

## Live demo

### Frontend app

Open this URL to review the deployed application:

- https://cerebras-asset-tracking-frontend.vercel.app

Useful pages:

- Manager dashboard: https://cerebras-asset-tracking-frontend.vercel.app/manager
- Reconciliation report: https://cerebras-asset-tracking-frontend.vercel.app/manager/reconcile
- Technician receive flow: https://cerebras-asset-tracking-frontend.vercel.app/tech/receive
- Technician store flow: https://cerebras-asset-tracking-frontend.vercel.app/tech/store
- Technician deploy flow: https://cerebras-asset-tracking-frontend.vercel.app/tech/deploy
- Technician transfer flow: https://cerebras-asset-tracking-frontend.vercel.app/tech/transfer
- Test barcode page: https://cerebras-asset-tracking-frontend.vercel.app/dev/barcodes

### Backend API

The backend API is deployed separately on Render:

- API health check: https://cerebras-asset-tracking-api.onrender.com/health
- API root: https://cerebras-asset-tracking-api.onrender.com
- API base URL used by the frontend: https://cerebras-asset-tracking-api.onrender.com/v1

Note: `/v1` is an API base path, not a standalone browser page. Opening `/v1` directly may return `Route not found`; the frontend uses it as the prefix for API requests.

The frontend is deployed on Vercel and points to the Render-hosted Fastify API.

Note: the API is on Render's free tier, so the first request may take several seconds to wake up after inactivity. After the API wakes up, the app responds normally.

## Overview

This is my submission for the Asset Tracking take-home challenge.

I built a focused MVP for two user groups:

- Technicians can receive, store, deploy, and transfer assets through scan-first workflows under `/tech`.
- Managers can review assets, inspect asset event history, and run a three-way reconciliation report under `/manager`.
- A developer barcode page is available at `/dev/barcodes` so reviewers can test the scan flows with real seeded asset tags, storage locations, rack locations, and badge values.

The implemented Next.js app lives in [`starter/`](./starter).

## Main routes

- `/tech/receive`
- `/tech/store`
- `/tech/deploy`
- `/tech/transfer`
- `/manager`
- `/manager/assets/[tag]`
- `/manager/reconcile`
- `/api/reconcile`
- `/dev/barcodes`

## Local setup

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

The API runs on:

```text
http://localhost:8080
```

The starter expects:

```text
API_BASE_URL=http://localhost:8080/v1
API_TOKEN=local-dev-token-1234567890
```

`API_TOKEN` stays server-side. Browser requests go through `/api/upstream/*`, which attaches the bearer token.

## Deployment environment

The deployed frontend uses:

- `API_BASE_URL=https://cerebras-asset-tracking-api.onrender.com/v1`
- `API_TOKEN=local-dev-token-1234567890`
- `NEXT_PUBLIC_APP_URL=https://cerebras-asset-tracking-frontend.vercel.app`

`API_TOKEN` is only used server-side by the Next.js API proxy.

The frontend is deployed on Vercel and points to a Render-hosted Fastify API. The API uses Render's free tier, so the first request after inactivity may take several seconds to wake up.

## Useful test values

```text
Received asset: C0001583
Stored asset: C0001571
In-service asset: C0001601
Disposed edge case: C0001595

Storage barcode: STORAGE-A1
Rack barcode: RACK-A1
Transfer badge: tech-mike
```

## Implementation summary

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

## Pushback / tradeoffs

- The brief asks for scannable Code 128 or QR barcodes. I used QR codes because they are easy to scan with phones and simple for reviewers to test from the browser.
- The reconciliation data is intentionally noisy. I ranked findings by severity and limited the visible report to the first 80 findings so the page stays usable.
- The manager dashboard shows the first 60 matching assets instead of all rows at once. At this data size, pagination would be the next improvement.
- I did not build offline mode, hardware pairing, authentication, bulk import/export, or a full camera scanner because those were out of scope or lower priority than the core scan and reconciliation workflows.

---

# Asset tracking challenge

A take-home challenge for software engineering interns. Candidates build a frontend on top of a small local backend that simulates the operational asset tracking system of a multi-site research lab.

This is a **monorepo** with two apps you run side by side:

- [`api/`](./api) — small Node/Fastify backend with a seeded SQLite database. Candidates don't modify it.
- [`starter/`](./starter) — the Next.js starter that candidates fork. API client, types, base components, and stub pages already wired up.

## Quick start

```bash
pnpm install

# Runs the API on :8080 and the starter on :3000
pnpm dev
```

Open http://localhost:3000.

The starter reads `API_BASE_URL` and `API_TOKEN` from `starter/.env`. Copy `starter/.env.example` to `starter/.env` if you don't have one. Both are server-side only — the browser hits a proxy at `/api/upstream` that adds the token, so it never reaches the client.

## What's in here

| Document | For |
|---|---|
| [`docs/CHALLENGE.md`](./docs/CHALLENGE.md) | The candidate-facing brief |
| [`docs/CONTEXT.md`](./docs/CONTEXT.md) | Background on the kind of system this is and why each piece exists. Optional. |
| [`api/README.md`](./api/README.md) | How to run and test the API |
| [`starter/README.md`](./starter/README.md) | How to run the starter |
| [`starter/docs/api-reference.md`](./starter/docs/api-reference.md) | The API contract |
| [`starter/docs/tips.md`](./starter/docs/tips.md) | Notes for candidates |
| [`starter/docs/happy-path.md`](./starter/docs/happy-path.md) | 10-step smoke test for candidates |

## Testing

```bash
pnpm test          # all packages
pnpm --filter @asset-tracking/api test
pnpm --filter @asset-tracking/starter test
```

## License

MIT. See [LICENSE](./LICENSE).
