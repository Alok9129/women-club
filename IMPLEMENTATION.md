# Marketplace implementation checklist

Existing project: vanilla browser JavaScript, native Node HTTP, SQLite. No Git repository is present. Preserve source changes and the existing data directory. Tests use isolated databases; do not reset live data.

- [x] Phase 1: account recovery, verification, distinct onboarding, password compatibility.
- [x] Phase 2: geographic hierarchy, provenance, PIN mappings, validated import and administration.
- [x] Phase 3: catalogue consistency, selected-service pricing, distinct home/venue booking.
- [x] Phase 4: assignment, cancellation/reassignment, concurrency regressions.
- [x] Phase 5: dashboard integration and same-tab navigation regressions.
- [x] Phase 6: consented booking-scoped tracking and honest ETA boundary.
- [x] Phase 7: payment/notification boundaries, documentation, full tests and build.

External dependencies: verified geographic dataset, delivery credentials, routing and payment adapters. None may be represented as configured until verified. Private evidence uploads remain disabled until private storage is configured.

## Validation and delivery

- All seven phases have integrated local implementation or explicitly disabled external adapters.
- Full test suite: 64 passing after final source changes; syntax validation passed.
- Existing live database backed up to data/backups/before-marketplace-upgrade-20261011-023304.
- Compared existing users, addresses, bookings, payments, refunds, artists, parlours, offerings, parlour services, reviews and tickets before/after migrations: identical record hashes.
- New migrations 003?007 applied; no production/user data reset.
- Browser inventory: no connected browser; visual/mobile/GPS acceptance remains manual.
- See DEPLOYMENT.md for detailed known limitations and manual acceptance checklist.

## Changed files

Modified: marketplace.mjs, marketplace.js, beauty-home.js, index.html, scripts/build.mjs, scripts/check.mjs, .env.example, README.md, tests/marketplace.test.mjs, tests/dashboard-navigation.test.mjs.

Added: account-recovery.mjs, geography.mjs, tracking.mjs, routing.mjs, payment-service.mjs, notifications.mjs, migrations/003-account-recovery.sql, migrations/004-geography.sql, migrations/005-service-modes.sql, migrations/006-tracking.sql, migrations/007-payment-ledger.sql, scripts/import-locations.mjs, tests/account-recovery.test.mjs, tests/geography.test.mjs, tests/service-modes.test.mjs, tests/marketplace-fixture.mjs, tests/tracking.test.mjs, tests/payment-service.test.mjs, tests/upgrade-http.test.mjs, DEPLOYMENT.md, IMPLEMENTATION.md. Generated dist rebuilt from source.

## Awaiting external setup

Verified full district dataset; account email delivery credentials and real delivery verification; payment gateway adapter/checkout/refund execution; routing/map adapter; external booking notifications; mobile verification; secure private-document upload storage; production HTTPS/monitoring/load test; real browser/mobile/GPS QA. No public deployment performed.
