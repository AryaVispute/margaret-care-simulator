# Margaret Care Simulator

Voice practice for aged-care students. You talk with Margaret, a fictional 82-year-old with mild memory loss who is reluctant to shower, then get feedback on communication, consent and dignity.

**Status:** a text chat test page works at `/dev/chat`. Voice is not built yet.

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

## How a turn works

1. A distress check reads the student's message first. If the AI check fails, a keyword check is used.
2. If the student is distressed, the role-play stops and a fixed support message appears. Margaret does not reply.
3. Otherwise Margaret replies, and her trust score (0 to 100, starting at 40) goes up or down.
4. "End session" gives scores, quotes and tips on communication, consent and dignity.

Every AI answer is checked with Zod, retried once, then sent to the backup model. Tokens and response times go to the page and the server log, without any conversation text.

Margaret's character lives in `.claude/skills/margaret-persona/references/character.md`, and the app sends that file to the AI.

## Privacy

Keys stay on the server. Don't enter real student or resident details. The app never stores audio, names or conversations. With `MOCK_AI=false`, messages are sent to Google Gemini and Groq, and Google may use free-tier messages to improve its products.

Built with Next.js, TypeScript, Tailwind and shadcn/ui.
