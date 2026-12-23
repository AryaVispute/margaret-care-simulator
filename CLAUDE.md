# Margaret Care Simulator

A web app where an aged-care student talks by voice with Margaret, a fictional 82-year-old with mild memory loss who is reluctant to shower. It ends with feedback on communication, consent and dignity.

These rules are permanent.

## COST

- Use free tiers only. Never add a paid service or anything that needs a card.
- LLM: Gemini `gemini-3.1-flash-lite`, falling back to Groq `openai/gpt-oss-120b`. Distress check: Groq `openai/gpt-oss-20b`.
- Voice: Deepgram speech-to-text and Aura-2 text-to-speech, with the browser's built-in voice as fallback.
- `MOCK_AI=true` returns fake AI and voice replies. Automated tests always use it.

## AFTER EVERY PROMPT, IN THIS ORDER

1. Run lint, type check and build.
2. Use the webapp-testing skill to test the app in a real, VISIBLE Chromium window (`headless=False, slow_mo=300`). This overrides the skill's headless default. Test the new feature and earlier ones, check console errors, and take screenshots.
3. Fix failures and retest until everything passes.
4. Check that no keys or .env files are staged.
5. Commit with a clear message and push to origin main without asking me.
6. Tell me in simple English what was built, what was tested and the commit link.

Never push failing code. If still stuck after 3 tries, stop and explain.

## SAFETY

- Keys stay in `.env.local` and are used only on the server.
- No real student or resident data. Never store audio or names.

## SKILLS

- `frontend-design` for UI
- `webapp-testing` for tests
- `skill-creator` for project skills
- `docx` or `pdf` for the final note
