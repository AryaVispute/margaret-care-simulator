# Set-up, database and deployment

[Back to the README](../README.md)

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
cp .env.example .env.local   # skip if you already have one
npm run dev
```

Open http://localhost:3000. With `MOCK_AI=true` no keys are needed. For real replies, add your free keys to `.env.local` and set `MOCK_AI=false`.

http://localhost:3000/api/health shows which keys are set, never their values. On the real site it only says "ok".

## Database (optional)

The app works the same without a database. If Supabase is missing, slow, paused or down, the student sees no error and never waits.

1. Create a free project at https://supabase.com/dashboard.
2. Open the SQL Editor, run each file in `supabase/migrations` once, in order: `20261223000000_practice_sessions.sql`, then `20261223010000_daily_limits.sql`.
3. Put `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `.env.local`, then restart the app.

Mock mode saves in memory only and never touches the real database. Supabase pauses free projects after about a week of low activity, and you can restore them from the dashboard.

## Put it online

Made for Vercel's free Hobby plan, which is for personal, non-commercial use. Limits checked on 2026-12-23: requests up to 4.5 MB (ours stop at 2 MB) and 300 seconds for each function (ours stop at 30).

1. Import the GitHub repository at https://vercel.com/new.
2. Add `GEMINI_API_KEY`, `GROQ_API_KEY`, `DEEPGRAM_API_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `NEXT_PUBLIC_SITE_URL` (the public address). Leave out `MOCK_AI`. It is ignored there anyway.
3. Deploy, then do one short session.

Shared links show a picture, which needs the public address. If `NEXT_PUBLIC_SITE_URL` is missing, the app uses the project's own Vercel address, never localhost. The code is in `src/config/site.ts`.
