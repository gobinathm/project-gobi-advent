# Project Gobi Advent · Merry Fitmas

A responsive Christmas advent fitness app for the December 2026 season, built with React, TypeScript, Cloudflare Workers and D1. GitHub holds the source; Cloudflare hosts the frontend, API and database.

**Repository:** [gobinathm/project-gobi-advent](https://github.com/gobinathm/project-gobi-advent)

**Planned domain:** [advent.gobinath.com](https://advent.gobinath.com) (not yet deployed)

## Included

- Nickname/passphrase signup and login; no email required. Passphrases use salted PBKDF2 hashes, sessions use hashed random tokens and HttpOnly cookies. A downloadable recovery code resets the passphrase and revokes old sessions.
- Pick any combination of the three exact poster plans: 100 KM of Christmas (Dec 1–24), HYROX Advent (Dec 1–25), Christmas Abs (Dec 13–24).
- Preset emoji avatars or nickname initial; gentle mode swaps playful roasts for encouragement.
- Visual calendar, progress rings, workout totals, distinct movement days, and kilometres moved.
- Standalone workouts, fixed Toronto dates, locked future doors, late completion through Dec 25, undo, and honesty-based tracking.
- Alphabetical community board without ranking. Progress is relative to each participant’s selected challenges.
- Christmas Day celebration remains live through the last day. From Dec 26, completion is frozen, results are preserved, and the site announces Christmas 2027.
- Generated festive imagery, responsive layouts, keyboard focus, labelled dialogs and reduced-motion support.

## Local setup

Requires Node.js 24 and npm.

```sh
npm ci
npm run build
npm run db:local
npm run preview
```

Open the local address printed by Wrangler (normally http://localhost:8787). This uses a local SQLite database; no Cloudflare account is needed for local development. Login cookies are secure on HTTPS and work without Secure only on local HTTP.

For frontend hot reload, keep Wrangler running on port 8787 and run `npm run dev` in another terminal. Vite proxies `/api` to Wrangler. Frontend-only Vite without the API cannot sign in or save progress.

```sh
npm test
npm run build
```

## Worker compatibility

`wrangler.jsonc` uses compatibility date **2026-11-25**, which is supported by the installed workerd binary. The compatibility date selects runtime behaviour; it does not set the calendar year or change the December 2026 challenge dates. If local startup reports a newer unsupported compatibility date, use a date supported by the installed runtime or upgrade Wrangler and its bundled workerd together.

## One-time Cloudflare setup

1. Authenticate with `npx wrangler login`.
2. Create the production database: `npx wrangler d1 create advent-db`.
3. Replace the all-zero `database_id` in `wrangler.jsonc` with the returned database ID. The zero value is a local placeholder, not a provisioned database.
4. Apply migrations: `npx wrangler d1 migrations apply advent-db --remote`.
5. Deploy: `npm run deploy`.
6. Deployment configures `advent.gobinath.com` as a Workers custom domain through the `routes` entry in `wrangler.jsonc`. The domain must be managed in your Cloudflare account, and the deployment token needs Zone Read and DNS Edit for that zone in addition to the account permissions below. No new domain purchase is needed if you already own gobinath.com.

The default `workers.dev` URL can be used before the custom domain is configured. No paid plan or resource is automatically purchased. For this small cohort, start on free tiers and monitor actual usage. Password hashing must also be checked against the Worker plan’s CPU allowance; upgrade or adjust the authentication architecture if production metrics require it, rather than weakening the hash.

## GitHub Actions

The repository is `git@github.com:gobinathm/project-gobi-advent.git`. Push the initial commit to `main`, then configure:

**Repository secrets**

- `CLOUDFLARE_API_TOKEN`: scoped to the selected account with Workers Scripts Edit and D1 Edit, plus Zone Read and DNS Edit for the `gobinath.com` zone to configure the custom domain.
- `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID.

**Repository variable**

- `CLOUDFLARE_DATABASE_ID`: the database UUID returned at creation.

Create a `production` GitHub environment if you want deployment protection. `.github/workflows/deploy.yml` runs tests, type-checks/builds, and applies migrations locally for pull requests. Once `CLOUDFLARE_DATABASE_ID` is configured, main pushes and manual runs additionally apply production migrations and deploy the Worker. Until that variable is set, deployment is skipped while checks still run. Migrations are additive and versioned; never delete production data to deploy a new build.

The workflow provisions schema in an existing D1 database; the account, database resource, domain and repository secrets require the one-time setup above. Preview builds do not touch production.

## Rules and privacy

- All dates are determined server-side in `America/Toronto` for 2026. Change the shared season rules deliberately for a future season; the 2027 banner does not automatically enroll anyone into a new event.
- Full-plan totals remain visible for late joiners. Earlier dates are available for catch-up, not excluded from the denominator.
- Completing a distance door requires at least its listed target. Actual distance is optional and defaults to the target; kilometres may exceed 100 while calendar progress still counts each door once.
- A participant choosing only one challenge can earn 100% by completing that plan. Multiple workouts on one date count separately in workout totals and once in movement-day totals.
- Public community fields are limited to nickname, preset avatar, challenge enrollment and completed dates/counts. The board is accessible to signed-in participants. Never put real names or personal details in nicknames unless you want to share them.
- No injury/health data, photographs, or location data are collected. Recovery codes and passphrases are never returned by community or profile APIs.
- SQLite’s case-insensitive uniqueness covers ASCII nicknames; avoid visually similar Unicode aliases.
- Rate limits cover credential endpoints. A small D1 counter table stores hashed identifiers, never raw IP addresses. Expired session and limiter records can be periodically deleted for housekeeping.

## Deployment status

This source is prepared for your Cloudflare account. A live URL is only available once the account is authenticated, D1 is provisioned, and deployment succeeds. Do not treat the domain name in this README as a verified deployed site.

## Verification in this workspace

- Six automated tests passed, including the real API against an in-memory SQLite adapter: signup/login, recovery/session revocation, enrollment, date gating, distance validation, completion/undo, response privacy, and the post-Christmas freeze.
- TypeScript checking and the production Vite build passed.
- `wrangler deploy --dry-run` successfully bundled the Worker and static assets with the D1 binding.
- The local D1 migration command succeeded. Wrangler 4.170.0 started the Worker successfully with compatibility date 2026-11-25, and the local website returned HTTP 200. Browser visual QA and production smoke testing remain outstanding.
- A clean `npm ci` succeeded using the portable committed lockfile; npm audit reported zero vulnerabilities. A compatible `ws` override patches the development runtime’s WebSocket dependency. GitHub Actions also uses `npm ci`.
- Cloudflare authentication is not configured here, so no production database or live site has been created.
