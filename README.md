# Project Gobi Advent · Merry Fitmas

A responsive Christmas advent fitness app for the December 2026 season, built with React, TypeScript, Cloudflare Workers and D1. GitHub holds the source; Cloudflare hosts the frontend, API and database.

**Repository:** [gobinathm/project-gobi-advent](https://github.com/gobinathm/project-gobi-advent)

**Live site:** [advent.gobinath.com](https://advent.gobinath.com)

## Included

- Nickname/passphrase signup and login; no email required. Passphrases use salted PBKDF2 hashes, sessions use hashed random tokens and HttpOnly cookies. A downloadable recovery code resets the passphrase and revokes old sessions.
- Pick any combination of the three exact poster plans: 100 KM of Christmas (Dec 1–24), HYROX Advent (Dec 1–25), Christmas Abs (Dec 13–24).
- Preset emoji avatars or nickname initial; gentle mode swaps playful roasts for encouragement.
- Visual calendar, progress rings, workout totals, distinct movement days, and kilometres moved.
- Standalone workouts, fixed Toronto dates, locked future doors, late completion through Dec 25, undo, and honesty-based tracking.
- Alphabetical community board without ranking. Progress is relative to each participant’s selected challenges.
- Christmas Day celebration remains live through the last day. From Dec 26, completion is frozen, results are preserved, and the site announces Christmas 2027.
- Generated festive imagery, responsive layouts, keyboard focus, labelled dialogs and reduced-motion support.
- Personalized 25%, 50%, 75%, and 100% milestone cards for each challenge: Instagram Story (1080 × 1920) or square post (1080 × 1080), downloadable PNGs, supported device sharing, and an optional nickname/avatar.

## Local setup

Requires Node.js 24 and npm.

```sh
npm ci
npm run build
npm run db:local
npm run preview
```

Open the local address printed by Wrangler (normally http://localhost:8787). The current `DB` binding has `remote: true`, matching the selected setup: local preview uses the hosted `advent-db` and requires Cloudflare authentication. `npm run db:local` only applies schema to a local copy; it does not initialize the hosted database. To use an isolated local database instead, set `remote: false` in `wrangler.jsonc`, run `npm run db:local`, and restart preview. Login cookies are secure on HTTPS and work without Secure only on local HTTP.

For frontend hot reload, keep Wrangler running on port 8787 and run `npm run dev` in another terminal. Vite proxies `/api` to Wrangler. Frontend-only Vite without the API cannot sign in or save progress.

```sh
npm test
npm run build
```

## Worker compatibility

`wrangler.jsonc` uses compatibility date **2026-11-25**, which is supported by the installed workerd binary. The compatibility date selects runtime behaviour; it does not set the calendar year or change the December 2026 challenge dates. If local startup reports a newer unsupported compatibility date, use a date supported by the installed runtime or upgrade Wrangler and its bundled workerd together.

## One-time Cloudflare setup

1. Authenticate with `npx wrangler login`.
2. The `advent-db` database has already been created with ID `d9c3f31d-0763-4f5b-9b45-ee850da8e9d2`. Do not create a duplicate. For a separate environment, create its database with `npx wrangler d1 create <new-name>`.
3. Keep a single D1 binding named `DB`, as required by the Worker. `wrangler.jsonc` now points to the real database ID. The `remote: true` setting makes local preview use this hosted database too.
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

- `CLOUDFLARE_DATABASE_ID`: `d9c3f31d-0763-4f5b-9b45-ee850da8e9d2` (the existing database UUID).

Create a `production` GitHub environment if you want deployment protection. `.github/workflows/deploy.yml` runs tests, type-checks/builds, and applies migrations locally for pull requests. Once `CLOUDFLARE_DATABASE_ID` is configured, main pushes and manual runs additionally apply production migrations and deploy the Worker. Until that variable is set, deployment is skipped while checks still run. Migrations are additive and versioned; never delete production data to deploy a new build.

The workflow provisions schema in an existing D1 database; the account, database resource, domain and repository secrets require the one-time setup above. Preview builds do not touch production.

## Milestone sharing

Each challenge unlocks a card at 25%, 50%, 75%, and 100% of its daily workouts. Distance challenge milestones use completed calendar workouts, consistent with the calendar progress; optional extra kilometres do not unlock doors or award 100% early. Thresholds use exact ratios: the 25-day HYROX plan first unlocks 25% after 7 workouts and reaches 100% only after all 25.

A newly earned milestone opens the card creator after a completion is saved. Previously earned milestones remain accessible on the dashboard, including after Christmas. Undoing a completion recalculates eligibility. The participant picks a Story or square layout and can omit their nickname and avatar. Cards are created locally using canvas and the bundled artwork; there is no per-card AI request, upload, database storage, or new service cost. No additional personal data is collected for sharing.

`Share image` opens the device share menu if file sharing is supported, or downloads the PNG otherwise. Instagram posting is manual: the participant chooses their destination/audience and uploads the image. The app never posts automatically or requests an Instagram account connection. A share-menu success means the file was handed off, not that Instagram published it.

## Rules and privacy

- All dates are determined server-side in `America/Toronto` for 2026. Change the shared season rules deliberately for a future season; the 2027 banner does not automatically enroll anyone into a new event.
- Full-plan totals remain visible for late joiners. Earlier dates are available for catch-up, not excluded from the denominator. The dashboard suggests today’s workout or the first unfinished earlier door, without requiring double workouts. A public timezone note explains that all doors follow Toronto time even if a participant’s local date is different.
- Completing a distance door requires at least its listed target. Actual distance is optional and defaults to the target; kilometres may exceed 100 while calendar progress still counts each door once.
- A participant choosing only one challenge can earn 100% by completing that plan. Multiple workouts on one date count separately in workout totals and once in movement-day totals.
- Public community fields are limited to nickname, preset avatar, challenge enrollment and completed dates/counts. The board is accessible to signed-in participants. Never put real names or personal details in nicknames unless you want to share them.
- The signup and footer explain: “No real name, email, phone number, photo, or location required. Just a nickname and your festive progress.” An accessible public “What we store” dialog explains the data retained by the app. Avoid claiming that no personal information is collected: a nickname and activity records can still identify someone.
- We do not request real names, emails, phone numbers, uploaded photographs, or geolocation. Workout completion and optional kilometre records are stored as described above. Recovery codes and passphrases are never returned by community or profile APIs.
- Cloudflare processes connection data to serve and protect the site. An essential session cookie keeps participants signed in. The application includes no advertising trackers or third-party analytics. The notice also explains protected credential/session records and hashed rate-limit identifiers.
- Share images stay on the participant’s device until they choose to share them. Only the visible card is exported, never a session token, passphrase or recovery code.
- SQLite’s case-insensitive uniqueness covers ASCII nicknames; avoid visually similar Unicode aliases.
- Rate limits cover credential endpoints. A small D1 counter table stores hashed identifiers, never raw IP addresses. Expired session and limiter records can be periodically deleted for housekeeping.

## Deployment status

The app is deployed at https://advent.gobinath.com with the existing D1 database. The late-start and mobile profile update was deployed as Worker version `bd1e8165-df7a-47b4-ba73-113d65be2d1c`. GitHub Actions remains available for subsequent deployments after its secrets and repository variable are configured.

## Verification in this workspace

- Thirteen automated tests passed (including milestone threshold, cross-challenge isolation, undo/repeat handling, and export-size coverage), including the real API against an in-memory SQLite adapter: signup/login, recovery/session revocation, enrollment, date gating, distance validation, completion/undo, response privacy, and the post-Christmas freeze.
- TypeScript checking and the production Vite build passed.
- `wrangler deploy --dry-run` successfully bundled the Worker and static assets with the D1 binding.
- The local D1 migration command succeeded. Wrangler 4.170.0 started the Worker successfully with compatibility date 2026-11-25, and the local website returned HTTP 200. The new privacy dialog and share cards were checked in a browser, including 390px mobile width, PNG downloads at both requested dimensions, and nickname-free export. Production homepage, JavaScript and CSS responses, the signed-out API response, and the login error path were smoke-tested. No test accounts or fake workout completions were added to the hosted database.
- A clean `npm ci` succeeded using the portable committed lockfile; npm audit reported zero vulnerabilities. A compatible `ws` override patches the development runtime’s WebSocket dependency. GitHub Actions also uses `npm ci`.
- The hosted database has been created by the owner and its ID is configured. The initial production migration `0001_initial.sql` was applied successfully to this database. The website is deployed at https://advent.gobinath.com.
