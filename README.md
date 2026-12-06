# Women Club

A beauty-service marketplace for Prayagraj built with **HTML, CSS, vanilla JavaScript, Node.js and SQLite**. Customers book services; artists, parlour owners and administrators manage appointments through role-based dashboards.

## Features

- Searchable service catalogue and persistent service bag.
- Home appointments and parlour visits with provider-specific pricing.
- Artist matching by skills, coverage, schedules and travel buffers.
- Transactional booking acceptance to prevent conflicting reservations.
- Booking history, cancellation, rescheduling, reviews and support.
- Hashed passwords, server-side sessions and role-based API permissions.
- Cash receipt tracking and in-app notifications.

## Run locally

Requires **Node.js 24+**. No npm runtime dependencies.

```sh
git clone https://github.com/Alok9129/women-club.git
cd women-club
```

Copy `.env.example` to `.env` and set `OWNER_PASSWORD` to your chosen owner password. Then run:

```sh
node --env-file=.env server.mjs
```

Open **http://localhost:5173**. Sign in at `/owner` and open the live administrator dashboard. `npm start` also runs the server, but does not load `.env` automatically.

The database and migrations are created automatically. Service definitions are included, but sample providers and customer accounts are not seeded. To try booking, register a provider, configure services, prices and availability, then approve the provider through the administrator dashboard.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html`, `style.css`, `beauty-home.js` | Homepage and catalogue |
| `marketplace.js`, `marketplace.css` | Booking interface and dashboards |
| `server.mjs` | Node HTTP server and owner login |
| `marketplace.mjs` | Marketplace rules, persistence and JSON API |
| `account-recovery.mjs`, `owner-auth.mjs` | Recovery and authentication |
| `payment-service.mjs`, `payments.mjs` | Payment boundaries and receipt ledger |
| `geography.mjs`, `routing.mjs`, `tracking.mjs` | Coverage, travel estimates and consented tracking |
| `migrations/` | Versioned database schema |
| `tests/` | Automated behaviour and API tests |
| `assets/` | Images and branding |
| `scripts/` | Build, validation and maintenance tools |

The earlier browser-local preview remains at `/legacy-preview`; its source and owner tools are retained for compatibility.

## Validation

```sh
npm run check
npm test
npm run check:service-images
npm run build
```

Tests use the Node.js built-in test runner and cover authentication, permissions, matching, pricing, concurrent booking acceptance, cancellation, recovery and payment boundaries. The build packages the Node application into `dist/`.

`npm run check` checks JavaScript syntax in the application, scripts and tests; it is not a linter. JavaScript uses two-space indentation, single quotes and semicolons. No formatter or third-party runtime dependency is required to run the project.

Keep source files at the project root, maintenance tools in `scripts/`, and automated checks in `tests/`. The build copies all retained assets, including those used by the legacy preview. Edit source files rather than the generated `dist/` copies.

## Current scope

Online payments, road maps/routing, SMS and WhatsApp are not connected. Email recovery requires configuration. Travel calculations use distance estimates; notifications are available in-app. Services requiring online advance payment remain unavailable without a gateway.

Credentials, local databases and generated builds are excluded from Git. See [DEPLOYMENT.md](DEPLOYMENT.md) for configuration, operational limitations and manual checks. This application requires a Node.js server; GitHub Pages alone cannot run its backend.
