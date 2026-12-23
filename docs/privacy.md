# Privacy

[Back to the README](../README.md)

Keys stay on the server. Don't enter real student or resident details. The app never stores audio, email or IP addresses, or device details. With `MOCK_AI=false`, recordings are sent to Deepgram (opted out of its model training) and messages to Google Gemini and Groq, and Google may use free-tier messages to improve its products.

## What we store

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
