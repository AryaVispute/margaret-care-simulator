# Margaret Care Simulator

Voice practice for aged-care students. You talk with Margaret, a fictional 82-year-old with mild memory loss who is reluctant to shower, then get feedback on communication, consent and dignity.

| Page | What it is for |
| --- | --- |
| `/` | What the tool is and how it works |
| `/practice` | Briefing, conversation, feedback, and the trainer screen if the student needs to stop |
| `/dev/voice` | Test page, not linked: talk with Margaret by voice |
| `/dev/chat` | Test page, not linked: the same conversation by typing |
| `/dev/voices` | Test page, not linked: compare voices for Margaret |
| `/dev/stats` | Test page, not linked: real numbers on length, speed and cost |

The `/dev` pages and `/api/dev` only work with `npm run dev`. On the real site they return 404.

## Run it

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

## Test it

One-time set-up:

```bash
python3 -m venv .venv
.venv/bin/pip install -r tests/requirements.txt
.venv/bin/python -m playwright install chromium webkit
```

Then:

```bash
npm run lint
npm run typecheck
npm run build
npm test        # opens visible Chromium and WebKit windows, never uses real keys
```

`npm run eval` is separate. It holds 12 scripted conversations with the real AI, using at most 60 calls to each provider, and writes `docs/eval-results.md`. If a free limit stops it, run it again later and it carries on. `npm run eval -- --failed "what was fixed"` reruns only what failed.

## How a turn works

1. With voice, Deepgram turns speech into text. Unclear speech is never sent to Margaret.
2. A distress check and Margaret's reply run at the same time, but her reply is held back until the check finishes. If the AI check fails, a keyword check is used.
3. If the student is distressed, the role-play stops and a fixed support message appears, spoken in a different voice. Margaret's reply is thrown away. The "Pause / I need help" button does the same without AI.
4. Otherwise Margaret replies, aloud if Deepgram or the browser can speak, and her trust score (0 to 100, starting at 40) goes up or down.
5. "End session" gives scores, quotes and tips on communication, consent and dignity.

Every AI answer is checked with Zod, retried once, then sent to the backup model. If Gemini takes longer than 4 seconds, the backup is asked straight away. Tokens and response times go to the page and the server log, without any conversation text.

Margaret's character lives in `.claude/skills/margaret-persona/references/character.md`, and the app sends that file to the AI.

The design rules are in `docs/design.md`. Set `NEXT_PUBLIC_SITE_URL` to the public address when the app goes online, so shared links show the picture.

Voices, limits and accents are in `src/config/voice.ts`. Prices for the cost estimate are in `src/config/prices.ts`.

## Limits and security

All limits are in `src/config/limits.ts`.

| Limit | Each visitor, each day | Whole app, each day |
| --- | --- | --- |
| Turns with Margaret | 50 | 90 |
| AI feedback | 25 | 45 |
| Voice recordings | 70 | 130 |
| Lines read aloud by Deepgram | 90 | 200 |

- One session has at most 25 turns, 60 seconds for each recording and 1,500 characters for each message.
- **The whole app can only handle about 90 turns a day.** Groq's free plan allows 100 distress checks a day, and each turn needs one. That is about 9 sessions of 10 turns.
- When a limit is reached, the student sees a kind message and can still end the session and get feedback. If the AI can't write it, a simple summary without scores is shown.
- The keyword distress check and "Pause / I need help" come before every limit and also work offline.
- Students on the same network, such as a classroom, share one visitor limit.
- The daily counts are kept in Supabase. Without it, each copy of the server counts for itself, so the limits are looser.
- The APIs refuse requests from other websites. This stops other sites and casual misuse, but a determined person can fake it. The daily limits are the real protection.
- Student text is treated as untrusted. Code, not the AI, works out trust and checks quotes, and clear distress words are caught before any AI sees them.

## Put it online

Made for Vercel's free Hobby plan, which is for personal, non-commercial use. Limits checked on 2026-12-23: requests up to 4.5 MB (ours stop at 2 MB) and 300 seconds for each function (ours stop at 30).

1. Import the GitHub repository at https://vercel.com/new.
2. Add `GEMINI_API_KEY`, `GROQ_API_KEY`, `DEEPGRAM_API_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `NEXT_PUBLIC_SITE_URL` (the public address). Leave out `MOCK_AI`. It is ignored there anyway.
3. Deploy, then do one short session.

## Privacy

Keys stay on the server. Don't enter real student or resident details. The app never stores audio, email or IP addresses, or device details. With `MOCK_AI=false`, recordings are sent to Deepgram (opted out of its model training) and messages to Google Gemini and Groq, and Google may use free-tier messages to improve its products.

### What we store

| What | When | Why | How long |
| --- | --- | --- | --- |
| Session: random id, start and end time, how it ended, number of turns, voice or text, final trust score | Every session, except distress | To see if the tool is being used and works | 30 days |
| Scores for communication, consent and dignity | Finished sessions with feedback | To see where students need more help | 30 days |
| Usage: service, model, tokens, seconds of audio, characters spoken, time taken, estimated cost | Every session, except distress | To check speed and cost | 30 days |
| Transcript, quotes, tips and "what went well", all cleaned | Only finished sessions where the student ticked the box | To improve the tool | 30 days |
| Only that the session ended early, and the date | Distress | To know how often it happens | 30 days |
| A visitor code made from the IP address, a secret and the date, and how many times each limit was used. The address itself is never stored, and the code is different every day | Every visit that uses AI, voice or saving | To share the free limits fairly | Up to 2 days |
| A scrambled copy (SHA-256) of the delete code | Every session, except distress | So only that browser tab can delete the data | 30 days |

- **Cleaning is not perfect.** Before saving, names, phone numbers, emails and addresses are replaced with `[removed]`, using patterns and a list of common names. Unusual names in small letters, nicknames, place names in small letters, and details that identify someone without naming them can get through. It also removes some harmless words. This is why saving words is off by default.
- **Stopping early:** if a student leaves or presses "Pause / I need help", their words are not saved, even if the box was ticked.
- **Deleting:** the feedback screen has "Delete my saved data". It needs a random code that exists only in that browser tab, so it stops working once the page is closed. After that, the data goes at 30 days.
- **30 days:** a free Supabase Cron job runs every night, and each new save also clears old rows. Neither runs while a free project is paused, so old data then stays until the project is restored.
- **Access:** Row Level Security is on for every table with no public policies. Only our server can read or write. The database accepts at most 500 sessions a day, so nobody can fill the free plan.
- Supabase and the hosting service keep their own technical logs, which we don't control.

## Credits

Built with Next.js, TypeScript, Tailwind and shadcn/ui, plus these component libraries. The copied components were changed to fit this app, and each file says how. Full licence texts are in `docs/licences`.

| Library | Used for | Licence |
| --- | --- | --- |
| [Persona](https://persona.aceternal.in) (`persona-avatars`) | Margaret's face, `executive/ruth` | MIT. Its architecture follows [Winkfold](https://github.com/AdityaKodez/winkfold), also MIT |
| [Aceternal Components](https://components.aceternal.in) | Pinned Steps on the home page | MIT, copyright 2026 GeetEditz |
| [React Bits](https://reactbits.dev) | Stepper and Voice Pill | MIT + Commons Clause, copyright 2026 David Haz. Free to use inside an app, but the components may not be sold or redistributed on their own |
