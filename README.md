# Women Club - Prayagraj beauty marketplace

This upgrades the existing vanilla HTML/CSS/JavaScript + Node application. The Women Club palette, serif typography, original beauty photography and two-photo homepage composition are retained as design references. The live marketplace now uses server accounts and a durable SQLite database instead of browser-local booking records.

## Current upgrade

The integrated upgrade adds account recovery/email verification, geographic reference import, true parlour visits, service metadata, private verification statements, booking-scoped consented location sharing, customer-authorized replacement dispatch, and payment reconciliation boundaries. See [DEPLOYMENT.md](DEPLOYMENT.md) for setup, migrations 003?007, limitations and the manual acceptance checklist. The live gateway, routing/map, external booking notifications and private document uploads remain unconfigured.

## Run

Requires **Node.js 24 or later**. There are no npm runtime dependencies.

```sh
npm start
```

Open `http://localhost:5173`. The existing private `.owner-account.json` remains supported. Sign in at `/owner` with the existing owner password, then select **Open the live platform administrator dashboard**. That sign-in also establishes an administrator session for `/dashboard`.

For a fresh installation without the old owner account, set `OWNER_PASSWORD` before starting. Do not use an example password for a live installation. Environment values may be supplied by the host or a private `.env` file:

```sh
node --env-file=.env server.mjs
```

Copy `.env.example` to `.env` and fill only the values you need. Node does not automatically load `.env` when running `npm start`.

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port; default 5173 |
| `HOST` | Bind address; default 127.0.0.1 |
| `DATABASE_PATH` | Durable SQLite path; default `data/marketplace.sqlite` relative to the application |
| `OWNER_PASSWORD`, `OWNER_EMAIL` | Fresh installation's legacy owner sign-in; existing protected account file takes precedence |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE` | Optional first administrator bootstrap when no admin exists; password >=10 characters and valid Indian mobile number |
| `OWNER_MAIL_API_KEY`, `OWNER_MAIL_FROM`, `OWNER_MAIL_BASE_URL` | Optional legacy owner password recovery mail; environment values override the private JSON fallback |
| `NODE_ENV=production` | Requires HTTPS because authentication cookies become Secure |

Remove bootstrap credentials from deployment environment after creating the administrator. Keep private files and database backups outside publicly served directories. The Node server serves only explicitly allowed public files.

## First real provider setup

1. A parlour owner registers a server account and creates the business profile, operating hours, coverage, home-visit policies and actual service prices.
2. Each artist registers their own account, publishes working hours, breaks, leave dates, coverage, exact skills, duration and prices. They can request parlour membership using its profile ID, or remain independent.
3. The platform administrator reviews and approves the parlour and artist. Exact service skills need approval when the service requires it; owners can verify skills only for their own platform-verified staff.
4. An eligible artist enables **Accepting bookings**. The toggle does not override schedules, coverage, verification, leave, booking limits or existing reservations.
5. Customers create accounts and save Home/Work addresses, then book through a parlour profile or the available-artist flow.

No sample businesses, artists, reviews, bookings or ratings are inserted into the live database. The initial configuration contains Prayagraj localities and the requested service definitions, but no invented provider prices. Administrators should review enabled zones and business policies before accepting customers.

## Implemented booking behavior

- Two entry points: **Choose a Parlour** and **Find an Available Artist**, with scheduled and next-available appointment options and optional direct artist selection.
- Exact enabled/approved service matching, including Bridal, Basic and Touch-up as distinct skills. Multiple services must be fulfilled by one eligible artist.
- Configurable cities, locality keywords/landmarks/pincodes, active service zones, saved addresses, optional GPS coordinates and a manual address fallback.
- Every slot is evaluated in IST against opening hours, breaks, leave, total service duration, party size, travel buffers, daily limits, advance notice and existing appointments.
- Without coordinates, explicit zone coverage is authoritative. With coordinates, straight-line distance and a configurable conservative travel-time estimate are also checked. This is not a live traffic ETA or road-routing service.
- Server-calculated artist/parlour prices, add-on service line items, travel and peak fees, coupons, configured taxes, commissions and cancellation policies. Prices are stored in integer paise.
- Auto Match discloses candidate quotes and the maximum authorised price. Assignment cannot exceed this reviewed ceiling. Repricing requires a fresh review.
- Sequential, small-group and administrator-assisted offers with expiry, decline/retry, in-app notifications, no-artist outcomes and alternative slots.
- Database `BEGIN IMMEDIATE` transactions, one accepted-offer uniqueness constraint, customer idempotency, duplicate active-start prevention and booking-overlap triggers. Acceptance rechecks actual eligibility and price inside the transaction.
- Artist offers contain approximate locality, selected services, party size and time. Full customer address, contact and personal instructions are returned only to the customer, assigned artist and platform administrators. Parlour owners receive operational booking information without the exact private address.
- Backend-controlled booking lifecycle, customer history, draft selections, status history, cancellation, rescheduling with renewed matching, provider progress updates and support tickets.
- Customer, artist, parlour-owner and administrator dashboards; server-enforced role and ownership permissions, verification, catalogue/zone management, review moderation, search, pagination and audit records.
- In-app notifications and 15-second dashboard polling; dispatch expiry is processed every five seconds while the Node server runs and when a dashboard is refreshed. Pending state survives a restart.
- Genuine completed-booking reviews, one per booking, and accurate visible review averages/counts.
- Cash at Service, explicit provider-recorded cash receipts and administrator-recorded manual cash refund tracking. No payout or online payment is fabricated.

## Data and migrations

`migrations/001-marketplace.sql` creates the relational schema, foreign keys, indexes and overlap/assignment constraints. `002-integrity.sql` adds booking event history, minimal draft storage and duplicate active-start prevention. Migrations 003?007 add recovery, geography, service modes, tracking and payment ledgers; see DEPLOYMENT.md.

Migrations run idempotently on application startup. To apply them explicitly:

```sh
npm run migrate
```

Use durable local disk for the database. Back up the database consistently (SQLite backup or stop the server before copying the database and its WAL files). Do not place a running SQLite database on a network filesystem. The implementation is intended for a single application deployment with a shared local SQLite database; distributed hosting requires an appropriate shared transactional database and worker arrangement.

Existing localStorage profiles and requests are **not erased** or imported as verified real accounts. They remain accessible at `/legacy-preview`; the historical owner dashboard at `/owner` is explicitly labelled browser-local. The old data model is untrusted, so it cannot safely be promoted into live identities or real reservations automatically.

## Payments and integrations

`payments.mjs` defines the payment-provider boundary. The unconfigured adapter rejects create, verify and refund operations. `/api/payments/verify` returns an unavailable error; a browser success flag can never mark a payment paid. No raw card data is stored.

No online gateway, merchant credentials or webhook secret existed in this project. A real adapter still needs order creation with server amounts, signature verification, provider reconciliation and idempotent payment/refund callbacks. Mandatory advance-payment services are deliberately unavailable until that integration exists. Cash bookings remain available only while the administrator enables them.

Cash receipts explicitly say they were recorded by the provider. Manual cash refunds require an administrator-entered evidence/reference and do not move funds. Cancellation fees are disclosed and recorded as due, not silently charged.

Maps, road routing, SMS, WhatsApp, push and transactional booking email are not configured. In-app notifications work. Existing owner-password recovery via Resend remains separate; configure it with `OWNER_MAIL_API_KEY`, `OWNER_MAIL_FROM` and `OWNER_MAIL_BASE_URL` (the private `.owner-mail.json` remains a compatibility fallback). No SMS/WhatsApp delivery is claimed.

Reference-photo uploads are disabled. Providers may publish HTTPS profile-photo and portfolio links. No user-supplied remote image is downloaded by the server. Secure private uploads would require validated file handling and private storage before enabling that option.

## Checks and build

```sh
npm run check
npm test
npm run build
```

`check` runs JavaScript syntax validation. The repository has no TypeScript configuration or lint setup, so there is no type-check/lint command to report as passing.

Tests cover legacy behavior, authentication, exact skills, zones, distance, schedules, breaks/leave, travel buffers, parlour isolation and pricing, private-address serialization, dispatch retry/expiry, concurrent acceptance over HTTP and across independent SQLite connections, cancellation, rescheduling, prices/coupons, state transitions, cash refunds, genuine reviews and owner-login compatibility.

The build now packages the **Node application** into `dist/`, including migrations and public assets. It is no longer a static-only deploy. Run `node dist/server.mjs` with protected owner credentials and database configuration. Credentials, databases and existing customer records are not included. Do not expose all of `dist/` through a generic static server; use the application's allowlisted routes.

## Verification and remaining launch work

- Automated backend tests, JavaScript syntax checks and the server application build can run locally without external credentials.
- No browser surface was available in the implementation environment. Visual/mobile interaction, accessibility and real-device checks remain to be completed; responsive CSS alone is not a verified browser result.
- Optional GPS collects browser coordinates but does not provide a draggable interactive map. Manual locality selection is checked against enabled zones; arbitrary address geocoding is not available.
- Portfolio links are provider-authored; platform verification is an administrator decision, not automated identity-document verification.
- Account email verification and password recovery now have a configured-email workflow. Mobile ownership verification and automated payouts remain unavailable. Use HTTPS, a durable database, backups and appropriate operational monitoring before a public rollout.
- Provider review, business policies, actual prices, service coverage and external payment/communication configuration must be completed by the platform operator.

Important source files: `marketplace.mjs` (domain/API), `marketplace.js` (UI), `marketplace.css`, `index.html`, `server.mjs`, `payments.mjs`, `migrations/`, `tests/marketplace.test.mjs`, `.env.example`, and `scripts/`.
