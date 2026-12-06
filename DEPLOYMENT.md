# Marketplace operation and acceptance guide

## Local execution

Node.js 24+ is required. The project has no external npm dependencies.

```powershell
Set-Location 'C:\Users\alok\OneDrive\Desktop\parlourl'
npm.cmd start
```

Open http://localhost:5173. If using environment configuration, start with `node --env-file=.env server.mjs`; `npm start` does not load `.env` automatically. The existing protected `.owner-account.json` remains authoritative. On a fresh installation, configure `OWNER_PASSWORD` before startup. Never publish that file.

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run build
```

## Hostinger VPS deployment

This application needs Node.js 24 and a durable local SQLite file. Use a Hostinger VPS with a persistent disk and a Node.js reverse proxy setup (for example, the Node.js/OpenLiteSpeed image or CloudPanel). The managed Node.js Web/Cloud deployment creates versioned build directories and documents MySQL/external database integrations; it does not establish that a local SQLite file survives redeployments. Do not put real customer bookings on managed hosting until persistent database storage and restore behavior have been confirmed for that plan.

1. Create a Hostinger VPS with a current Ubuntu LTS image and a public IPv4 address. Keep the app on one VPS and one SQLite database; this code is not configured for multiple server instances.
2. Point your domain's `@` A record to the VPS IPv4 address. Add a `www` A record too, or a `www` CNAME to the root domain. If your DNS is hosted elsewhere, make these changes with that DNS provider. Keep existing MX records if you use domain email. DNS changes can take time to propagate.
3. Install Node.js 24, Git, and a process manager (PM2) on the VPS. Add the project through a private GitHub repository or upload the source archive. Do not upload `.env`, `.owner-account.json`, `.owner-mail.json`, or any live database to a public repository.
4. In the app directory, run `npm install` (there are currently no runtime packages) and `npm run build`. Create a private persistent directory such as `/var/lib/parlourl`, owned by the Linux account that runs the app.
5. Create a private `.env` file with `PORT=5173`, `HOST=127.0.0.1`, `DATABASE_PATH=/var/lib/parlourl/marketplace.sqlite`, `NODE_ENV=production`, and `PUBLIC_BASE_URL=https://your-domain`. Set a strong `OWNER_PASSWORD` only for a fresh install; if restoring an existing installation, copy its protected owner-account file securely. Add `OWNER_MAIL_API_KEY`, `OWNER_MAIL_FROM` and `OWNER_MAIL_BASE_URL` only if you configure legacy owner recovery email. Do not commit `.env` or paste secrets into deployment logs.
6. Start the built application with `node --env-file=.env dist/server.mjs` under PM2, configure PM2 to start it after reboot, and verify the app responds locally on port 5173. Configure OpenLiteSpeed/CloudPanel as a reverse proxy from the domain to `127.0.0.1:5173`; keep port 5173 closed to public traffic.
7. Issue and enable a Let's Encrypt certificate for both the root domain and `www` in the VPS panel. Force HTTPS only after the certificate works, then confirm `PUBLIC_BASE_URL` matches the public HTTPS origin.
8. Back up the SQLite database consistently (stop the app or use SQLite's backup support), including WAL files if present. Keep backups off the VPS and test restoring one before accepting real bookings.
9. Check `/`, `/owner`, `/dashboard`, account registration, a test booking, logout, HTTPS cookies, and email recovery if configured. Monitor disk space, process health, and database backups.

Hostinger's [Node.js VPS setup guide](https://www.hostinger.com/tutorials/deploy-node-js-application/), [custom-domain guide](https://www.hostinger.com/support/how-to-connect-a-custom-domain-to-a-node-js-application/) and [VPS DNS guide](https://www.hostinger.com/support/1583227-how-to-point-domain-to-your-vps-at-hostinger/) cover their current panel flows. Panel labels can change; follow the matching VPS/Node setup, not the static frontend workflow.

Start the packaged application with `node --env-file=.env dist/server.mjs`. Use an absolute `DATABASE_PATH` for deployment so source and packaged instances do not accidentally use different databases. Run only one application deployment against a database. `dist` is a Node application, not a directory to expose through a static web server.

## Database preservation and migrations

Migrations 001–002 are retained. New additive migrations:

- 003: hashed, expiring account reset/verification tokens and email-verification records.
- 004: geographic hierarchy, many-to-many PIN mappings, service-zone links and unverified legacy references.
- 005: service descriptions, preparation, modes and policy metadata; private provider decision history. The original fallback `Makeup & beauty` category is normalized without changing service IDs.
- 006: booking-scoped latest location and consent; no location history.
- 007: payment order/event/refund-request ledger and private provider verification statements.

New migrations run transactionally once, using the migration-version table. Existing customer, booking, provider, payment and address tables are not dropped or reset. Startup seeds remain compatible with the prior implementation. `npm.cmd run migrate` applies migrations explicitly. The application and importer also initialize migrations when opening a database.

Before an upgrade, stop the application cleanly and copy the database plus any remaining `-wal` and `-shm` files into a private, timestamped backup directory. Keep credentials backed up separately with restricted permissions. Do not copy only the database file while the server is writing. Restore with the server stopped, from a consistent backup set, then start and check the migration table and a known booking. Test restores on an isolated copy first. Store the production database on durable local disk, outside OneDrive/network synchronization and outside the public web root.

## Configuration

| Variable | Purpose |
| --- | --- |
| `PORT`, `HOST` | Defaults: 5173 and 127.0.0.1 |
| `DATABASE_PATH` | SQLite location; use an absolute persistent path in production |
| `NODE_ENV=production` | Enables Secure authentication cookies; requires HTTPS |
| `OWNER_PASSWORD`, `OWNER_EMAIL` | Fresh legacy owner bootstrap; existing owner account file takes precedence |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE` | Optional initial admin creation; remove after bootstrap |
| `PUBLIC_BASE_URL` | Canonical HTTPS origin used for account links; localhost allowed during development |
| `ACCOUNT_EMAIL_API_KEY`, `ACCOUNT_EMAIL_FROM` | Resend credentials and verified sender for account recovery/verification |
| `OWNER_MAIL_API_KEY`, `OWNER_MAIL_FROM`, `OWNER_MAIL_BASE_URL` | Optional legacy owner recovery email; overrides values in `.owner-mail.json` |

Account links use a URL fragment rather than a query string; the browser removes the token from the address bar before submitting it. Tokens are stored only as hashes, expire in 15 minutes, and are single-use. A password reset revokes all marketplace sessions for that account. No token is returned by the recovery API. Missing delivery configuration returns an explicit unavailable response. Known and unknown accounts receive the same generic response once delivery is configured; a failed send is never reported as a confirmed delivery.

The old platform-owner recovery configuration remains separate from customer mail. Set `OWNER_MAIL_API_KEY`, `OWNER_MAIL_FROM` and `OWNER_MAIL_BASE_URL` in the environment; an existing private `.owner-mail.json` still works as a compatibility fallback. Customer, artist and parlour-owner accounts use the new account mailer. Email verification is optional and recorded; it is not currently a mandatory booking gate. Mobile ownership verification is not configured. No SMS or WhatsApp messages are sent.

## Geographic reference imports

No complete verified Prayagraj dataset was provided. The original 10 localities are preserved as operator-defined service zones, with geographic records marked **Unverified**. Do not advertise these as an authoritative district directory.

Each JSON record requires `id`, `name`, `kind`, `parent_id`, `source`, `verification`, and `pins`. Supported kinds: district, tehsil, block, town, village, locality. PIN codes must be six-digit strings beginning with a nonzero digit. One PIN can map to several places. Verified records require an HTTPS source and verified administrative ancestors. Operators remain responsible for checking the source: the importer validates structure, not the truth of a website.

```powershell
node scripts/import-locations.mjs path-to-reviewed-dataset.json
node --env-file=.env scripts/import-locations.mjs path-to-reviewed-dataset.json --apply --admin-id EXISTING_ADMIN_ID
```

The first command validates a complete dataset without opening or changing the database. `--apply` requires an existing active admin account. Imports reject duplicate IDs/names, invalid hierarchy, missing provenance and malformed PINs. Admin dashboard also supports small JSON imports, reference search and zone linking. API import bodies are limited to 32 KB; use the CLI for larger datasets (maximum 5,000 records per batch).

An imported place does not become serviceable automatically. Link it to an existing service zone, then manage that zone's enabled status separately. Provider coverage still controls booking eligibility. For a linked verified place, supplied customer PIN codes must match verified mappings. Unverified legacy zones retain the previous manual-address behavior. A shared PIN search requires the customer to select an exact locality.

## Provider setup and booking modes

Use **Join as provider** for independent artists/staff or parlour owners, and **Join as customer** for customers. Login roles always come from the server. No public admin registration exists.

Providers publish prices, duration, schedules, breaks, leave, coverage, radius, HTTPS portfolio links and mode support. Staff request membership in an approved parlour; identity and required skills need administrator approval. Private verification statements are visible only to administrators. Private document/file uploads remain disabled; implementing them requires validated private storage, size/type controls and access-controlled delivery.

Home-service bookings use the customer's saved address and provider coverage/radius. Parlour visits require an approved venue with `Parlour visits` enabled and assigned staff with that mode enabled. They use the venue address, venue price, opening hours and policies, and charge no home-travel fee. Existing configurations default to home service enabled and venue visits disabled, avoiding silent changes to provider commitments.

Admin **Service descriptions, modes & policies** manages metadata separately from the existing service identity/approval form. New live services appear in the catalogue without requiring an editorial photo; a local illustration is used when none exists. Service-price filters use the selected service. Quotes are authoritative server calculations. Cash bookings remain the supported production payment mode.

The matching engine preserves exact skills, approval, schedules, conflicts and price ceilings. A configurable fairness weight penalizes artists with more appointments on the requested day. Provider cancellation allows the customer to explicitly request another eligible artist within the previously reviewed ceiling. Paid bookings require payment resolution before reassignment. Already-tried artists are not offered the same request indefinitely.

## Tracking and routing

On a confirmed home-service booking, the assigned artist can select **Arrival & location → Start sharing my location** and grant browser permission. They can stop sharing. Other providers, owners and unrelated customers cannot publish or retrieve coordinates; the assigned customer, artist and platform admin can view the relevant booking.

Server validation checks consent, assignment, booking status, coordinate ranges, accuracy, freshness, ordering and a 10-second minimum update interval. Only the latest location is stored. It expires after two minutes without updates; periodic dispatch processing prunes it. Stop-sharing and lifecycle transitions remove stored tracking immediately. Closing the page clears the watch and attempts an authenticated stop request; if a connection is lost, server expiry handles cleanup.

No live map is configured. `routing.mjs` is an explicit server-only adapter boundary; `trackingWithEta` uses it only when a real adapter supports road ETA and both endpoints have coordinates. Until then, customers see appointment time, status, and an honest unavailable message. Never substitute straight-line distance for road ETA. Configure a chosen vendor, server-held credentials, vendor response validation and request timeouts before enabling an adapter. Routing output and real GPS need real-device acceptance testing.

## Payments and notifications

`payments.mjs` remains **unconfigured**. There is no payment simulation, checkout claim or accepting arbitrary gateway credentials. `payment-service.mjs` adds a provider-neutral order and reconciliation boundary; `/api/payments/order`, `/api/payments/webhook`, and `/api/payments/refund-request` reject operations while no adapter is configured.

A production adapter must implement gateway-idempotent order creation and verify signatures over the raw webhook bytes before returning normalized events. The ledger validates INR amounts, records unique provider events, handles replay safely and represents paid/failed/partial/full-refund states without overwriting recorded cash receipts. The callback tests use a test-only signed adapter, not a real gateway. Gateway refunds are recorded as requests; no transfer is claimed until verified gateway evidence arrives. Vendor refund submission, refund reconciliation, checkout UI and credentials remain integration work. Advance-payment services remain unavailable.

In-app notifications continue to work. `notifications.mjs` explicitly reports external booking email/SMS/WhatsApp as unconfigured; account email configuration does not imply booking notifications are delivered. Admin can inspect integration availability without seeing secret values. Recorded cash totals are shown separately from booking quotations; neither is an automatic payout.

## Production readiness and unresolved work

- No browser automation surface was available. Mobile layout, keyboard flow, browser back/forward and actual GPS permission/denial need manual acceptance. Automated navigation tests are not browser tests.
- Configure HTTPS and a trusted reverse proxy, appropriate request/time limits, backups, monitoring, and durable local storage. Rate limits are process-local and socket-IP based; configure edge limits carefully when using a reverse proxy. Do not trust client-supplied forwarding headers.
- Password hashing and SQLite work are synchronous. Load test the expected traffic and move expensive work to workers/shared services before scaling beyond a single deployment.
- Directory queries currently load and filter collections in memory. Production scale may require indexed query pagination and a separate dispatch worker.
- Geographic source verification, account email delivery, payment gateway, routing/map, private uploads and external booking notifications require operator/vendor setup. No credentials or complete district dataset were invented.
- Category/service duplicates from historical IDs remain separate to preserve existing bookings and skills; merging IDs needs a reviewed data migration.
- This is tested application code, not a penetration-test certification or authorization to deploy publicly.

## Manual acceptance checklist

1. Register one customer, artist and parlour owner through their labelled entry points. Verify direct API role escalation is rejected.
2. Configure account mail on a test deployment; test valid, expired and reused reset links and verify old sessions stop working.
3. Publish and approve real provider profiles/skills. Confirm unapproved and suspended providers cannot receive offers.
4. Import reviewed geography, search a shared PIN, link a zone and test a mismatched PIN and disabled coverage.
5. Book the same service at home and at an opted-in parlour. Compare address, prices, travel fees, policies and available staff.
6. Have two providers try accepting one group offer; verify one winner. Test leave, conflicting appointments and offer expiry.
7. Test cancellation/rescheduling and provider cancellation with customer-authorized replacement.
8. Refresh each dashboard and category URL; test browser Back/Forward and the bag across categories. Check phone/tablet widths and keyboard focus.
9. On HTTPS, test GPS allowed, denied, stopped, stale and terminal-booking cases using two separate accounts/devices. Confirm no fabricated ETA/map appears.
10. Record a real test cash receipt; check totals and manual refund records. With no gateway, verify order/callback requests remain unavailable.
11. Verify support/reviews and notifications. Test a database restore and packaged build before any public rollout.
