# Fitness App

A personal, game-style fitness tracker for iPhone (installable web app). Your workout plan comes first: the app walks you through each workout set by set and you confirm each set. Training, walks, protein and sleep feed three stats (Strength, Cardio, Focus) that level up with sessions per week (averaged over 4 weeks) and fade if you stop.

## Privacy
- All workout, sleep, protein and body data is stored only on the phone (IndexedDB). Export/import a backup file from Settings.
- Fonts are self-hosted; no analytics, no third-party requests.
- When reminders are on, the server stores only: a random device id, the push address, time zone, reminder times, which weekdays have a workout or walk, the protein target number, and today's done/not-done flags.

## Stack
- `src/` Preact + TypeScript + Vite app. `src/engine.ts` holds all game rules (tested in `src/engine.test.ts`).
- `public/sw.js` service worker (offline cache, notifications).
- `worker/` Cloudflare Worker: serves the app, stores reminder settings in KV, sends Web Push every 15 minutes via a cron trigger.

## Develop
```
npm install
npm test
npm run build
node scripts/vapid-keys.mjs > .dev.vars && echo 'VAPID_SUBJECT=mailto:you@example.com' >> .dev.vars
npx wrangler dev
```

## Deploy
Pushing to `main` runs tests and deploys with GitHub Actions once these repository secrets exist:
- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token from the "Edit Cloudflare Workers" template
- `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account id

The first deploy creates the KV namespace and the VAPID keys automatically.

## Install on iPhone
Open the site in Safari, tap Share, then Add to Home Screen. Open it from the home screen and turn on reminders in Settings (iOS 16.4+).
