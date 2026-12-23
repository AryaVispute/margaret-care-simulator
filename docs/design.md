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

## Colours

| Name | Value | Used for |
| --- | --- | --- |
| Paper | `#fafcfb` | Page and panels |
| Ink | `#1d2f2a` | Text |
| Bottle green | `#17453b` | Headings, main buttons |
| Soft ink | `#4d625b` | Smaller notes |
| Shawl rose | `#f3bfc6`, deep `#a8505f` | Margaret's shawl, and the talk button while it listens |
| Dusk blue | `#2b3a67` on `#e9edf3` | Help and the trainer screen only |
| Leaf | `#1f8364` | The trust line in the feedback chart |

Dusk blue never appears anywhere else, so it always means "the role-play has stopped".

## Type

One family: **Atkinson Hyperlegible Next**, made for readers with low vision. Large bold headings set tight, 18px body text, lines under 65 characters. Sentence case everywhere. No all-caps labels and no monospace.

## Space and shape

- Steps of 4px. Sections breathe with 64 to 112px between them.
- Speech has one square corner. Buttons are gently rounded. Paper panels are nearly square, like a note card. No glass, glow or stacked shadows.
- Touch targets are at least 44px. The talk button is 72px.

## Motion

Only two things move: Margaret, and the light. With reduced motion, changes are instant.

## Library components (4 of the 6 allowed)

| Component | From | Where | What we changed |
| --- | --- | --- | --- |
| `Avatar` | Persona | Margaret, everywhere | Wrapped in `<Margaret />` with an armchair and shawl. The package is not edited |
| Pinned Steps | Aceternal Components | Home, how it works | Our type, readable contrast, no glass counter or blur |
| Stepper | React Bits | Briefing | Our colours, icons and larger buttons, no frosted frame |
| Voice Pill | React Bits | Conversation | Uses our microphone stream and never opens its own. Holding Space works |

Buttons are shadcn/ui.

## Screens

- **Home:** Margaret's room beside one sentence and one button. Then three pinned steps.
- **Briefing:** a paper note on a plain wall. One thing at a time.
- **Conversation:** Margaret fills the screen. Captions sit below her, controls below that. No score.
- **Trainer:** no Margaret, no room, no movement. Dusk blue on pale blue, plain words, two buttons.
- **Feedback:** a printed page. What went well comes first.
