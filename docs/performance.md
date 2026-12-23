# Speed and cost

[Back to the README](../README.md)

**These are small samples:** one live session and one local session, both on 2026-12-23. Treat them as a first look, not a benchmark.

## Average time for each step

| Step | Live site | Local | Calls measured (live / local) |
| --- | --- | --- | --- |
| Speech to text | 1.5 s | 1.3 s | 3 / 1 |
| Distress check | 0.2 s | 0.4 s | 3 / 3 |
| Margaret's reply | 3.2 s | 3.1 s | 3 / 3 |
| Text to speech | 3.4 s | 3.3 s | 4 / 4 |
| Feedback | 3.0 s | 1.9 s | 1 / 1 |

- **The full wait:** on the live site, the time from letting go of the talk button to hearing Margaret was 10.0, 9.6 and 7.4 seconds. The average is 9.0 seconds. This was not measured locally.
- **Why it is slow:** Gemini timed out in two of the three live turns, so the app waited 4 seconds and then asked Groq. Those replies took 4.4 and 4.5 seconds. When Gemini answered, it took 0.7 seconds.
- The distress check and Margaret's reply run at the same time, so their times don't add up.
- The live test ran in a browser in India, while the live server was in the eastern US. The local test ran on the same computer as the browser.
- Speech times are measured in the browser and include the network. AI times are measured on the server.

## Estimated cost for each session

| Session | Turns | Estimated cost |
| --- | --- | --- |
| Live | 3 by voice | US$0.0118 |
| Local | 1 by voice, 2 typed | US$0.0122 |

The average is US$0.012 from 2 sessions. The app runs on free tiers, so nothing was charged. The estimate uses the paid prices in `src/config/prices.ts`, checked on 2026-12-23. Longer sessions would cost more.

## Home page speed

Lighthouse 12 scores for the built app on one Mac, before and after the visual effects were added on 2026-12-23. Each number is the middle of 3 runs. The first mobile run was slower both times (89 before, 82 after).

| | Before | After |
| --- | --- | --- |
| Performance, phone | 96 | 97 |
| Performance, computer | 100 | 100 |
| Accessibility | 100 | 100 |
| Main content shown, phone | 2.7 s | 2.7 s |
| Layout movement | 0 | 0 |

Lighthouse's phone test uses a small screen, where the particles and cursor trail are off by design.
