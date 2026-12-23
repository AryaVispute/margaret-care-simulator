# Limits and security

[Back to the README](../README.md)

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
