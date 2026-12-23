# How it works

[Back to the README](../README.md)

## Pages

| Page | What it is for |
| --- | --- |
| `/` | What the tool is and how it works |
| `/practice` | Briefing, conversation, feedback, and the trainer screen if the student needs to stop |
| `/dev/voice` | Test page, not linked: talk with Margaret by voice |
| `/dev/chat` | Test page, not linked: the same conversation by typing |
| `/dev/voices` | Test page, not linked: compare voices for Margaret |
| `/dev/stats` | Test page, not linked: real numbers on length, speed and cost |

The `/dev` pages and `/api/dev` only work with `npm run dev`. On the real site they return 404.

## A turn, step by step

1. With voice, Deepgram turns speech into text. Unclear speech is never sent to Margaret.
2. A distress check and Margaret's reply run at the same time, but her reply is held back until the check finishes. If the AI check fails, a keyword check is used.
3. If the student is distressed, the role-play stops and a fixed support message appears, spoken in a different voice. Margaret's reply is thrown away. The "Pause / I need help" button does the same without AI.
4. Otherwise Margaret replies, aloud if Deepgram or the browser can speak, and her trust score (0 to 100, starting at 40) goes up or down.
5. "End session" gives scores, quotes and tips on communication, consent and dignity.

Every AI answer is checked with Zod, retried once, then sent to the backup model. If Gemini takes longer than 4 seconds, the backup is asked straight away. Tokens and response times go to the page and the server log, without any conversation text.

Margaret's character lives in `.claude/skills/margaret-persona/references/character.md`, and the app sends that file to the AI.

The design rules are in [design.md](design.md).

Voices, limits and accents are in `src/config/voice.ts`. Prices for the cost estimate are in `src/config/prices.ts`.
