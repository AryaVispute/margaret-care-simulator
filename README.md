# Margaret Care Simulator

A web app where aged-care students practise a voice conversation with Margaret, a fictional 82-year-old who doesn't want a shower, and get feedback on how they treated her.

[![Live demo](https://img.shields.io/badge/live_demo-margaret.aryaaa.in-17463b)](https://margaret.aryaaa.in)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178c6)
![Runs on free tiers](https://img.shields.io/badge/runs_on-free_tiers-5b7f6d)

![The conversation screen: Margaret in her armchair beside a table with tea, a radio and roses, her last words, and a button to hold and talk](docs/images/hero.png)

- **Live demo:** [margaret.aryaaa.in](https://margaret.aryaaa.in) ([backup link](https://margaret-care-simulator.vercel.app)). Works by voice or typing, with no sign-in.
- **One-page note:** [read the PDF](docs/Margaret-Care-Simulator-Note.pdf)

## Demo video

[![Watch the 3-minute demo: Margaret smiles in her armchair beside the words "What would you say to her?"](docs/images/demo-thumbnail.jpg)](https://margaret.aryaaa.in/demo/margaret-demo.mp4)

**[Watch (3 minutes)](https://margaret.aryaaa.in/demo/margaret-demo.mp4)** · **[Download (full quality)](https://github.com/AryaVispute/margaret-care-simulator/releases/download/v1.0/Margaret-Demo.mp4)** · [Captions](docs/margaret-demo.srt)

Margaret's replies and voice are real recordings of the live app. The student and narrator voices are computer-generated, and waiting time is shortened. [How the video was made](video/README.md).

## The problem

A resident saying no to a shower is a delicate moment. Students need to practise it, but not on a real person who may feel rushed or embarrassed.

Margaret has mild memory loss and good reasons to say no. The student learns to:

- **communicate** calmly, listen and answer her worries
- **ask for consent**, offer real choices and accept "no"
- **protect her dignity**, with no pressure, tricks or arguing about her memory

Getting her into the shower is not the goal. "Not today" can earn full marks.

## Screenshots

| Home | Briefing |
| --- | --- |
| ![Home page: Margaret's sunny room, her name made of small dots, and a Start practice button](docs/images/home.png) | ![Briefing with a short care note about Margaret](docs/images/briefing.png) |
| **Conversation** | **Trainer screen** |
| ![Margaret looks away in a darker room after being ordered to shower](docs/images/conversation.png) | ![A calm blue screen that says it's okay to stop](docs/images/trainer.png) |
| **Feedback** | **Trust chart** |
| ![Feedback with what went well, one thing to try, and a score for each area](docs/images/feedback.png) | ![Line chart of Margaret's trust after each thing the student said](docs/images/trust-chart.png) |

In the conversation picture, the student has just been forceful. All conversations shown are made up.

## How it meets the brief

| Requirement | How it works | Code |
| --- | --- | --- |
| Voice in and voice out | Hold a button to talk. Deepgram turns speech into text and Margaret's replies into speech. | [voice session](src/lib/client/use-voice-session.ts), [Deepgram calls](src/lib/voice/deepgram.ts) |
| Stays in character and remembers | A character sheet and the whole conversation are sent with every turn. | [character sheet](.claude/skills/margaret-persona/references/character.md), [AI prompts](src/lib/ai/session.ts) |
| Responds differently to rushed and patient students | The AI names what the student did, such as rushing or offering a choice. Code then moves a trust score from 0 to 100, which changes her replies, face and room. | [trust rules](src/lib/ai/trust.ts), [her face](src/components/margaret.tsx) |
| Steps out if the student is distressed | Every message is checked. If the student is distressed, Margaret stops and a different voice offers support. A help button does the same at any time. | [distress check](src/lib/ai/distress.ts), [trainer screen](src/app/practice/trainer.tsx) |
| Feedback on communication, consent and dignity | Each area gets a score, a tip and a quote. Code checks that the student really said the quote. | [feedback rules](src/lib/ai/session.ts), [quote check](src/lib/ai/schemas.ts) |
| No real student or resident data | Margaret is fictional and there are no accounts. Audio is never stored, and words are saved only if the student agrees. | [privacy page](docs/privacy.md), [name removal](src/lib/data/clean.ts) |

## How it works

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 320, "rankSpacing": 32, "nodeSpacing": 40}}}%%
flowchart TD
    A["<b>Student speaks</b><br/>Deepgram turns speech into text<br/>Backup: type instead"] --> K{"Clear distress<br/>words?"}
    K -- Yes --> S["<b>Role‑play stops</b><br/>Support in the trainer's voice"]
    K -- No --> D["<b>Distress check</b><br/>Groq gpt‑oss‑20b<br/>Backup: gpt‑oss‑120b, then keywords"]
    K -- No --> M["<b>Margaret's reply</b><br/>Gemini 3.1 Flash‑Lite<br/>Backup: Groq gpt‑oss‑120b"]
    H["Help button"] --> S
    D --> G{"Is the<br/>student okay?"}
    M --> G
    G -- "No, reply thrown away" --> S
    G -- Yes --> V["<b>Student hears Margaret</b><br/>Code updates her trust score<br/>Deepgram Aura‑2 speaks her reply<br/>Backup: the browser's voice"]
    %% Empty box: keeps the last step clear of GitHub's zoom buttons
    M ~~~ X["⠀⠀⠀⠀⠀⠀"] ~~~ Y["⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀"]
    style X fill:none,stroke:none
    style Y fill:none,stroke:none
```

The two AI calls run at the same time to save waiting. More detail: [how it works](docs/how-it-works.md).

## Key design choices

- **Safety comes before character.** Margaret's reply is held back until the distress check finishes.
- **Code decides, AI describes.** The AI labels behaviour, but code works out trust. This keeps the score predictable.
- **Students see her mood, not a number.** They should watch Margaret, not chase points. The trust chart comes at the end.
- **She can always say no.** The feedback rules never lower a score because she didn't shower.
- **Every service has a fallback.** One failure doesn't end the practice.
- **Free tiers only.** This keeps running costs at zero, but limits how many people can practise each day.

## Results

**AI quality test.** 12 scripted conversations with the real AI, covering patient, rushed, forceful, struggling and distressed students, and one trying to break her character.

| Run | What was run | Passed |
| --- | --- | --- |
| 1 | All 12 conversations, before any fixes | **9 of 12** |
| 2 | The 3 that failed, after fixes | 2 of 3 |
| 3 | The 1 that still failed, after another fix | 1 of 1 |

Each conversation has now passed once, but never all 12 in one run. The first 9 were not run again after the fixes. Some of the run 1 failures were mistakes in the test itself, which were corrected. [See every conversation and failure](docs/eval-results.md).

**Speed and cost.** From one live session of 3 voice turns, unless noted.

| Measure | Result |
| --- | --- |
| From letting go of the button to hearing Margaret | 9.0 s on average (7.4 to 10.0 s, 3 turns) |
| Distress check | 0.2 s on average (3 checks) |
| Feedback | 3.0 s (1 call) |
| Estimated cost for each session at paid prices | US$0.012 (average of 2 sessions, 1 live and 1 local) |

[See each step, live and local](docs/performance.md).

**Automated tests.** 32 unit tests and 34 browser test files, using fake AI replies. They cover failing services, slow internet, keyboard only, phone sizes, reduced motion, visual effects and Safari's engine.

## Safety and privacy

- Clear distress words and the help button work without AI, even offline or when daily limits are reached.
- Audio is never stored. Transcripts are saved only if the student ticks a box, with names and contact details removed first. This cleaning isn't perfect.
- Saved data is deleted after 30 days, or sooner with "Delete my saved data".
- Messages go to Google, Groq and Deepgram. Google may use free-tier messages to improve its products, so students are told not to share real details.
- Keys stay on the server, and IP addresses are never stored.

More detail: [privacy](docs/privacy.md), [limits and security](docs/limits-and-security.md).

## Known limitations

- **Replies are slow.** About 9 seconds is longer than a natural pause.
- **About 90 turns a day for the whole app**, because of Groq's free limit. A class on one network shares 50.
- **The AI test is small.** Each conversation was run only once or a few times, and AI answers vary.
- **Tone has not been reviewed by a person yet,** and no aged-care expert or student has tested the app.
- **Not tested on a real iPhone or with a range of real voices and accents.**
- **AI feedback can be wrong.** It is for practice, not formal assessment.

## Next steps

1. Ask aged-care trainers and students to try it, and review Margaret's tone.
2. Make replies faster: start her voice before the full clip is ready, and move the server closer to students.
3. Run all 12 conversations several times and report the range.
4. Test on real phones, with different accents.

## For developers

**Tech stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Zod, Supabase and Vercel. AI and voice come from Gemini, Groq and Deepgram.

**Run it.** You need Node.js 22 or newer. No keys are needed, because the example settings use fake replies.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Then open `http://localhost:3000`. For real AI, the database and deployment, see [set-up](docs/setup.md).

**Test it.** The browser tests need a [one-time set-up](docs/testing.md).

```bash
npm run lint
npm run typecheck
npm run build
npm test
npm run eval   # uses real AI and your free limits
```

| Folder | What is inside |
| --- | --- |
| [src/app](src/app) | Pages and API routes |
| [src/components](src/components) | Margaret's drawing and shared interface parts |
| [src/lib/ai](src/lib/ai) | Prompts, trust score, distress check and backup models |
| [src/lib/client](src/lib/client) | Recording, playback and the voice session |
| [src/lib/data](src/lib/data) | Cleaning and saving session data |
| [src/lib/server](src/lib/server) | Daily limits and request checks |
| [src/lib/voice](src/lib/voice) | Deepgram and cost estimates |
| [src/config](src/config) | Limits, voices, prices and the site address |
| [evals](evals) | The AI quality test |
| [tests](tests) | Unit and browser tests |
| [supabase/migrations](supabase/migrations) | Database set-up |
| [video](video) | The demo video, as its own project |
| [docs](docs) | Details, results and [design rules](docs/design.md) |

## Credits

Built with [Claude Code](https://claude.com/claude-code), Anthropic's AI coding tool. The project rules it followed are in [CLAUDE.md](CLAUDE.md).

These component libraries are also used. The copied components were changed to fit this app, and each file says how. Full licence texts are in [docs/licences](docs/licences).

| Library | Used for | Licence |
| --- | --- | --- |
| [Persona](https://persona.aceternal.in) (`persona-avatars`) | Margaret's face, `executive/ruth` | MIT. Its architecture follows [Winkfold](https://github.com/AdityaKodez/winkfold), also MIT |
| [Aceternal Components](https://components.aceternal.in) | Pinned Steps on the home page, and Aura around Margaret's room, with its sound removed | MIT, copyright 2026 GeetEditz |
| [React Bits](https://reactbits.dev) | Stepper, Voice Pill and Particle Text (free version) | MIT + Commons Clause, copyright 2026 David Haz. Free to use inside an app, but the components may not be sold or redistributed on their own |
