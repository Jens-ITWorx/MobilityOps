# Fleet Ops

**Self-hosted fleet operations, from booking to audited return.**

[Try the demo](#try-the-demo) · [Product walkthrough](#product-walkthrough) · [Architecture](#how-it-works) · [Deployment](#deployment-notes)

Fleet Ops is the app in the `MobilityOps` repository. It gives vehicle rental and service teams one place to manage vehicles, bookings, return inspections and data quality, and to look up operating procedures. This demo uses a fictional operator and synthetic records.

![Fleet Ops operations dashboard showing fleet availability, bookings and issues requiring attention](frontend/public/demo/dashboard.webp)

*Fleet Ops dashboard for the fictional Northstar Mobility fleet.*

## Try the demo

Requirements: Docker Engine with Compose and a recent `make` implementation.

```bash
cp .env.example .env
make demo
```

Open <http://localhost:1228>. No demo password is required. Choose **Highlights in 90 seconds** for a short guided tour, or enter as an operations manager or rental employee. API readiness is available at <http://localhost:8128/health/ready>.

The demo includes a deterministic dataset and a local knowledge provider. It does not require a live external AI service or production n8n endpoint.

## Product walkthrough

### Register a vehicle return

Confirm an inspection and see the updated vehicle and booking, the status of automation delivery and a link to the audit trail.

![Confirmed vehicle return with vehicle status, queued delivery and a link to the audit trail](frontend/public/demo/vehicle-return.webp)

### Review a duplicate customer

Compare records, choose which fields to retain and see where the booking history will move.

![Fleet Ops data quality workbench comparing two fictional customer records](frontend/public/demo/data-quality.webp)

### Find the relevant procedure

Ask how to handle a damaged return and inspect the cited evidence from the local demo knowledge provider.

![Fleet Ops Knowledge Hub showing a damage procedure answer with citations](frontend/public/demo/knowledge.webp)

## What you can do

| Area | Workflow |
| --- | --- |
| Fleet and bookings | Inspect vehicle availability, booking state, returns and maintenance context. |
| Controlled returns | Preview an inspection and commit the vehicle, booking, audit and outbox changes together. |
| Data quality | Review rule-backed issues, assignments, deadlines and explicit customer merges. |
| Knowledge | Ask procedural questions and inspect cited evidence; insufficient evidence stays unanswered. |
| Integrations | See delivery state, bounded retries and correlated audit events. |
| Administration | Manage roles, privacy exports, anonymisation and retention controls. |

## How it works

```mermaid
flowchart LR
    Web[React and TypeScript] --> API[FastAPI and role checks]
    API --> DB[(PostgreSQL)]
    API --> Knowledge[Grounded knowledge provider]
    DB --> Outbox[Transactional outbox]
    Outbox --> Automation[n8n integration]
```

The API owns operational state. Return processing is transactional; external automation receives an outbox event after the database commit. The demo can use bundled n8n, while a production installation can connect to an existing instance. The frontend is responsive and supports keyboard navigation.

## Demo boundaries

The local demo is intended for fictional data on a trusted development machine. Its password-free guided entry and deterministic knowledge provider make evaluation reproducible; they are not production authentication or a live RAGcore connection. Start a separate, configured installation before introducing real customer or vehicle data.

For a useful first check, complete a return and inspect its audit correlation and outbox status. A committed business transaction can succeed while an external workflow is pending or unavailable; verify delivery separately rather than repeating the transaction.

## Deployment notes

The Compose stack includes the web app, API, database and a local automation fallback. Copy `.env.example`, set unique credentials and an appropriate `N8N_WEBHOOK_URL`, then mount persistent PostgreSQL storage. Put the web endpoint behind HTTPS, verify `/health/ready`, and test backup and restore before use. The public source intentionally contains no private deployment configuration.

For development, use `make test`, `make lint`, `make e2e` and `npm run build --prefix frontend`. The main directories are `backend/` (API and migrations), `frontend/` (UI and browser tests), `contracts/` (integration schemas), and `knowledge/` plus `seed/` (fictional demo content).

## About this public copy

This repository is published from a reviewed private source commit. `PUBLIC_SOURCE_MANIFEST.json` records the source revision and file hashes. No private Git history is included. See [SECURITY.md](SECURITY.md) for vulnerability reporting and [LICENSE](LICENSE) for licensing.
