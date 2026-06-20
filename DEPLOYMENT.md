# Deployment Checklist

Things to do when deploying Kreave to production (Vercel). None of these are
needed for local development — they're for go-live.

## 1. Environment variables (Vercel → Project → Settings → Environment Variables)
Set everything from `.env.example` with production values:
- Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`
- `TOKEN_ENCRYPTION_KEY` — **reuse the exact same key** as local, or already-stored
  social tokens become undecryptable.
- `CRON_SECRET` — used to authorize the analytics sync route.
- `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET`
- `NEXT_PUBLIC_APP_URL=https://kreavebrand.com` (your real domain)

## 2. Update OAuth redirect URIs
In Google Cloud Console → Credentials → your OAuth client, add the production
redirect URI alongside the localhost one:
```
https://kreavebrand.com/api/social/youtube/callback
```
(Do the same for any other platform you add later.)

## 3. Wire the daily analytics sync (cron)  ← the deferred Phase 1 item
The route `app/api/cron/sync-analytics` refreshes every creator's social stats.
It's protected by `CRON_SECRET` and nothing calls it yet. To run it daily,
add a `vercel.json` at the repo root:
```json
{
  "crons": [{ "path": "/api/cron/sync-analytics", "schedule": "0 6 * * *" }]
}
```
Vercel Cron calls the path daily at 06:00 UTC. (Vercel automatically sends a
request; to require the secret, have the route also accept Vercel's cron header,
or front it with the `Authorization: Bearer <CRON_SECRET>` check we already have
by configuring the cron to include it.) Verify after deploy by checking that
`analytics_snapshots` gets a new row per account each day.

## 4. Supabase Auth settings
- Set the **Site URL** and **Redirect URLs** in Supabase → Authentication → URL
  Configuration to your production domain.
- Decide on **email confirmation** (currently a dashboard toggle): on for
  production is recommended.
