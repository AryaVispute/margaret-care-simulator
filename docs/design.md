# Design guide

**Feeling:** visiting someone in her own room on a quiet morning. Calm, warm and grown-up. Not a hospital, not a dashboard.

## The one memorable idea: the window light

Daylight falls through a window onto the wall behind Margaret. As she warms to the student, the light grows brighter and the wall warmer. When she is upset, the light fades. The room shows how she feels, so the student never needs a score on screen.

The light always comes with words, such as "Margaret looks away", so nothing depends on colour alone. Everything else stays quiet so this can be noticed.

| Mood | Trust | Wall | Light | Words |
| --- | --- | --- | --- | --- |
| Upset | below 35 | Rainy grey `#cdd6d8` | Almost gone | Margaret looks away |
| Unsure | 35 to 54 | Pale eucalyptus `#d3dfd6` | Faint | Margaret looks unsure of you |
| Calm | 55 to 69 | Sage `#d9e6d3` | Soft | Margaret seems more settled |
| Warm | 70 and up | Butter `#ece8c6` | Full morning sun | Margaret smiles at you |

## Her room

The room matches her care note. A side table holds strong tea, her roses and the radio. A tied-back curtain frames the daylight. These are flat shapes with soft shading, they never move after the page opens, and they hide when the room is too narrow for them.

## Colours

| Name | Value | Used for |
| --- | --- | --- |
| Paper | `#fafcfb` | Page and panels |
| Ink | `#1d2f2a` | Text |
| Bottle green | `#17453b` | Headings, main buttons |
| Soft ink | `#4d625b` | Smaller notes |
| Shawl rose | `#f3bfc6`, deep `#a8505f` | Margaret's shawl, and the talk button while it listens |
| Dusk blue | `#2b3a67` on `#e9edf3` | Help and the trainer screen only |
| Butter | `#f2dc9a` | Window light, the sunlight card and the aura |
| Sage | `#a9c79d` | The sunlight card and the aura |
| Leaf | `#1f8364` | The trust line in the feedback chart |

Dusk blue never appears anywhere else, so it always means "the role-play has stopped".

## Type

One family: **Atkinson Hyperlegible Next**, made for readers with low vision. Large bold headings set tight, 18px body text, lines under 65 characters. Sentence case everywhere. No all-caps labels and no monospace.

## Space and shape

- Steps of 4px. Sections breathe with 64 to 112px between them.
- Speech has one square corner. Buttons are gently rounded. Paper is nearly square, like a note card, with one soft shadow so it rests on the wall. No glass and no stacked shadows.
- Touch targets are at least 44px. The talk button is 72px.
- **Buttons** answer every touch: darker on hover, slightly smaller when pressed, and a solid 3px ring with a gap for the keyboard. The trainer screen changes colour only.

## Motion

Margaret and the light still lead. Four quiet effects join them, each in one place only:

| Effect | Where | Rules |
| --- | --- | --- |
| Opening | Home, once | The curtain draws back and daylight comes in, in under 2 seconds. Words are readable from the first moment |
| Particle name | Home, the word "Margaret" | Gathers once, then barely drifts. No glow and no click burst. Ordinary text until it is ready, on small phones and with reduced motion |
| Cursor trail | Home | A soft rose thread behind the normal cursor. Mouse or trackpad only. Stops drawing when the mouse rests |
| Sunlight card | Home, "Ready to meet Margaret?" | Window light crosses slowly behind the words. CSS only |
| Aura | Conversation, around the room | Lit while the student holds the talk button. Slower and fainter while waiting. Off when Margaret speaks. **Always silent**, because the microphone could record a chime |

- With reduced motion there are no particles, no trail and no moving light, and other changes are instant.
- **The trainer screen has none of these.** Nothing there moves.
- Effects never block a click, cover the help button or captions, or carry meaning alone.

## Library components (6 of the 6 allowed)

| Component | From | Where | What we changed |
| --- | --- | --- | --- |
| `Avatar` | Persona | Margaret, everywhere | Wrapped in `<Margaret />` with an armchair and shawl. The package is not edited |
| Pinned Steps | Aceternal Components | Home, how it works | Our type, readable contrast, no glass counter or blur |
| Aura | Aceternal Components | Conversation | Fits the room instead of the screen. The chime code is removed |
| Stepper | React Bits | Briefing | Our colours, icons and larger buttons, no frosted frame |
| Voice Pill | React Bits | Conversation | Uses our microphone stream and never opens its own. Holding Space works |
| Particle Text | React Bits, free version | Home | Tells us when it is ready, and leaves the words to the real heading |

Buttons are shadcn/ui. The cursor trail and sunlight card are our own.

## Screens

- **Home:** Margaret's room fills the first screen, with one sentence and one button on her wall. Then three pinned steps and the sunlight card.
- **Briefing:** a paper note on a plain wall. One thing at a time.
- **Conversation:** Margaret's room takes most of the screen. Captions, the talk button and the text box share one sheet of paper below it. No score.
- **Trainer:** no Margaret, no room, no movement. Dusk blue on pale blue, plain words, two buttons.
- **Feedback:** a letter on her table, with her portrait as the stamp. What went well comes first. Margaret was a dressmaker, so scores are five sewn buttons, always with the number in words. It prints as a plain page.
