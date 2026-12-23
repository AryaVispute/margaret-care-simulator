# Margaret Care Simulator

Voice practice for aged-care students. You talk with Margaret, a fictional 82-year-old with mild memory loss who is reluctant to shower, then get feedback on communication, consent and dignity.

**Status:** project set-up only. The home page and health check work; the voice conversation and feedback are not built yet.

## Run it

```bash
npm install
cp .env.example .env.local   # skip if you already have one
npm run dev
```

Open http://localhost:3000. With `MOCK_AI=true` no keys are needed. For real replies, add your free keys to `.env.local` and set `MOCK_AI=false`.

http://localhost:3000/api/health shows which keys are set, never their values.

## Test it

One-time set-up:

```bash
python3 -m venv .venv
.venv/bin/pip install -r tests/requirements.txt
.venv/bin/python -m playwright install chromium
```

Then:

```bash
npm run lint
npm run typecheck
npm run build
npm test        # opens visible Chromium windows, always in mock mode
```

## Privacy

Keys stay on the server. Don't enter real student or resident details. The app must never store audio or names.

Built with Next.js, TypeScript, Tailwind and shadcn/ui.
