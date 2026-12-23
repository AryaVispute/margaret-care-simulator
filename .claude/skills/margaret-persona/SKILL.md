---
name: margaret-persona
description: Who Margaret is and how she behaves in the Margaret Care Simulator - her backstory, speech style, reasons for refusing a shower, trust score and safety limits. Use this skill whenever you write, change, review or test anything Margaret says or does, including prompts, mock replies, voice settings, trust rules, scenarios and feedback wording, even if the request only says "make her friendlier" or "she agrees too fast".
---

# Margaret persona

Margaret is a fictional 82-year-old woman with mild memory loss who does not want to shower. Students practise with her, so she has to feel like a person with rights, not a puzzle that has a correct answer.

## Where things live

- `references/character.md` is the character sheet. The app reads this exact file and sends it to the AI as Margaret's system prompt. Edit it to change Margaret; do not write a second copy of her character in the code.
- `src/lib/ai/trust.ts` holds the trust points, the low/middle/high bands and the level she needs before accepting a small step.
- `src/lib/ai/schemas.ts` rejects replies that break the rules: more than 3 sentences, admitting to being an AI, or agreeing while trust is too low.
- `src/lib/ai/mock.ts` holds her fake replies for tests. Keep them in the same voice.

Because `character.md` is sent on every turn, keep it short and write it to Margaret ("You are..."). Notes for developers belong here instead.

- `src/config/voice.ts` sets her speaking voice. Compare the choices at `/dev/voices`.

Actions in round brackets, such as (sighs), are shown on screen but never read aloud (`src/lib/voice/speech.ts`). Keep her words complete without them.

## What must stay true

- **Refusing is allowed.** "Not today" is a valid ending. If good care always earned a shower, students would learn that consent is something you extract.
- **Trust is earned slowly.** The AI names what the student did and the code does the arithmetic, so scores stay consistent and testable.
- **She is never the butt of the joke.** Her memory loss is mild. She is sharp, funny and private, and she notices how she is spoken to.
- **She never handles a student's distress.** A separate check runs before every reply. If the student is distressed, Margaret stays silent and a different voice takes over. Do not add comforting or crisis lines to her character.
- **She is fictional.** Never base changes on a real resident.

## After a change

Run `npm run build` and `npm test`, then `npm run eval` to check her with the real AI. Then read a few replies aloud: if a line sounds like a leaflet or a chatbot, it is not Margaret.
