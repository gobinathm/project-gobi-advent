# Project Gobi Advent · Merry Fitmas

A little movement. A little festive madness. One welcoming community.

**[Join the challenge at advent.gobinath.com](https://advent.gobinath.com)**

Project Gobi Advent is a Christmas fitness calendar for people who want to move together, without a leaderboard or pressure to keep a perfect streak.

## Everyone is welcome

You don’t have to start on December 1. Join during the challenge, open today’s door, or catch up on an earlier workout when you feel like it. Missing a day is okay. You don’t need to squeeze two workouts into one day.

The December 2026 calendar follows **Toronto time** and closes at the end of December 25. Dates may differ from your local timezone.

## Pick your kind of Christmas fun

| Challenge                                                               | Calendar       |
| ----------------------------------------------------------------------- | -------------- |
| [100 KM of Christmas](https://advent.gobinath.com/challenges/distance)  | December 1–24  |
| [HYROX Advent Challenge](https://advent.gobinath.com/challenges/hyrox)  | December 1–25  |
| [12 Days of Christmas Abs](https://advent.gobinath.com/challenges/core) | December 13–24 |

Choose one challenge, two, or all three. Each day’s workout stands alone. Pick 25%, 50%, 75%, or 100% of the original distance, repetitions and hold times. You can set a usual version for each challenge or adjust on any day. Completing your version earns the same progress and celebrations.

The presents are shuffled into a stable layout with mixed festive colours. Future workouts stay hidden until their date arrives. Each challenge has its own invitation page, with device sharing, copy-link, and social-channel options.

Your dashboard tracks your progress, and the community board celebrates participation without ranking people. Shareable milestone cards unlock at 25%, 50%, 75%, and 100% of completed workout days, with Instagram Story and square-post formats.

## A nickname is plenty

No real name, email, phone number, uploaded photo, or location is required. Choose a nickname, a passphrase, and an optional preset avatar. Keep identifying details out of your nickname.

The app stores your nickname, avatar, challenge selections and workout versions, preferences, workout completions, and optional kilometres, plus protected login and session records. Other participants can see your nickname, avatar, chosen challenges, and completed days. They cannot see your passphrase, recovery code, or session details.

Cloudflare processes the connection information needed to host and protect the site. The app uses an essential sign-in cookie and does not include advertising trackers or third-party analytics. The website’s **What we store** notice explains this in more detail.

Milestone images are generated on your device. You choose whether to include your nickname and whether to share them. The app does not post to social media automatically.

## Development

Built with React, TypeScript, Cloudflare Workers, and D1. Requires Node.js 24 and npm.

```sh
npm ci
npm test
npm run build
```

For an isolated local preview, configure a D1 binding named `DB` with `remote: false` in your local Wrangler configuration, then run:

```sh
npm run db:local
npm run preview
```

Use your own Cloudflare resources for deployment. Keep API tokens and other credentials in private local configuration or GitHub Actions secrets; never commit them. The GitHub Actions workflow checks the application and supports deployment when the repository’s Cloudflare configuration is supplied.

## Follow along

[Instagram · @theprojectgobi](https://www.instagram.com/theprojectgobi/)

No competition. No pressure. Just movement & fun.
