# Demo video

[Back to the README](../README.md)

A 3-minute film of the live app, made with [Remotion](https://www.remotion.dev). It has its own `package.json` and is not part of the app's build, checks or deployment.

## What is real

- Every picture of the app is a recording of [margaret.aryaaa.in](https://margaret.aryaaa.in), made on 24 December 2026.
- Margaret's words and voice, and the trainer's voice, are the exact clips the app received. Only their volume was evened out. Their speed was never changed.
- The student's lines were played into Chromium's fake microphone, so the app's own speech-to-text heard them.
- The student and narrator voices are computer-generated: Deepgram Aura-2 `cordelia` and `draco`. Margaret is `athena` and the trainer is `hyperion`. "Priya" is a made-up student.
- For the opening shot, the words on the home page were hidden and its opening animation was slowed down. The end card uses her room from the end of the patient conversation.
- The demo sessions were not saved, so they are not counted in the app's own statistics.

## What was shortened

- **Waiting for replies.** The real wait in the 6 turns shown was 4.6 to 7.3 seconds, or 6.1 on average. The film says "around nine seconds" because that is the published average in [performance.md](../docs/performance.md), from 3 turns the day before. Each cut has a "Waiting time shortened" label.
- **Quiet gaps** between turns, and Margaret's hello at the start of each session.
- **Scrolling** on the home page plays about twice as fast.
- **Narration** in the distress, how it works and results scenes, to stay under 3 minutes.

## Takes

8 live turns were used. The patient and forceful conversations are both first takes. The distress session was recorded twice, because the first recording missed the trainer screen. The app behaved the same way both times.

## Make it again

You need the app's `.env.local`, its Python set-up from [testing](../docs/testing.md), and ffmpeg. Recordings, voices and music are not in Git. New recordings give new replies, so the session names, captions and times in `scripts/plan.py` need checking.

```bash
npm install
node --env-file=../.env.local scripts/voices.mjs        # narrator and student, from script.json
../.venv/bin/python scripts/record.py patient           # also: home, room, forceful, distress
scripts/assemble.sh patient-1                           # pictures into a clip
node --env-file=../.env.local scripts/listen.mjs public/voice/*.wav public/voice/*.mp3 > public/words.json
python3 scripts/plan.py                                 # every cut, caption and sound
npm run render
```

- Copy Margaret's clips from `raw/` to `public/voice/` as `m-p1.mp3` and so on, and the trainer's as `t-d1.mp3`. Save the music as `public/music/m.mp3`. The thumbnail also needs a still of her warm room, `public/clips/warm.png`.
- `record.py` stops after 20 live turns in total, because of Groq's free daily limit.
- To use your own voice for the student, put `p1.wav` to `p4.wav`, `f1.wav`, `f2.wav` and `d1.wav` in `audio/student/`, then change the note in the opening scene.
- Remotion sends no usage reports, because no licence key is set. It is free for individuals and small teams.

## Credits

- **Music:** "Meditation Impromptu 02" by Kevin MacLeod ([incompetech.com](https://incompetech.com)). Licensed under Creative Commons: By Attribution 4.0, [creativecommons.org/licenses/by/4.0](https://creativecommons.org/licenses/by/4.0/). It was shortened and made quieter, and it is silent in the distress scene.
- **Font:** Atkinson Hyperlegible Next, SIL Open Font License.
