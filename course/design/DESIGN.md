# Design of the course

One idea: **a hand-made picture book that answers back.** Paper, ink, one loud orange, and a black cat who reacts to how you're doing.

## Colour

| Token | Value | Job |
|---|---|---|
| `--paper` | `#f5eee2` | Every background |
| `--card` | `#fffaf2` | Anything you can press or read closely |
| `--ink` | `#1b1918` | Text, main buttons, the tab bar |
| `--orange` | `#f05a1a` | Where you are, and progress. Text on paper uses `--orange-ink` |
| green banner | `#204435` | Section headers, right answers |
| `--pink`, `--sage` | | Second and third covers for cards, tiles and people |
| `--yes`, `--not` | `#2f9e62`, `#c3301c` | Answer marks only. Always with a tick or a cross |

Strength of memory is one orange scale, pale to dark (`--h1` to `--h4`). Green never means "strong", only "right".

## Type

- **Serif** for headings and numbers, **hand** for buttons, pinyin and asides, **sans** for sentences you read.
- Chinese to learn is set in Song (serif). Chinese inside a running sentence is Hei (sans), so learners meet both shapes.
- Pinyin sits above the word, never beside it. Punctuation belongs to the word before it.
- Nothing below 13 px. Chinese you're asked about is never below 20 px.

## Shape

Corners are slightly uneven (`5px 9px 6px 10px`), like cut card. Main buttons have a torn edge. Chosen items tilt about one degree. Shadows are solid ink, like the edge of a book, never blurred.

## Movement

| What | How |
|---|---|
| Opening a screen | It grows out of the thing you pressed: 480 ms, `cubic-bezier(.2,.9,.25,1)` |
| Closing it | It shrinks back into it: 340 ms, `cubic-bezier(.4,0,.2,1)` |
| Presses, chosen items | Spring, `cubic-bezier(.3,1.35,.4,1)` |
| Tab marker | One shape that slides between tabs |
| Numbers | Digits roll to the new value |
| Cards | Flip on a spring, follow the finger, 110 px is an answer |
| Next question | Slides in from the right, old one leaves in 120 ms |

Movement always says where something came from or what changed. With reduced motion on, screens swap without it.

## Answer marks

- Right: a green ring draws itself, then the tick, on green. Wrong: a red ring, then the cross, on pale red.
- Under it, a dot moves along a line from how sure the app was of that word to how sure it is now.
- Scores fill a ring: green from 70%, orange below.
- A miss goes on the mistakes list with what was picked instead. Two right answers clear it.
- A missed question returns twice at most in a lesson, with its answers in new places.

## Voice

Short, warm and specific. Praise the thing done ("No choices, no hints, still right."), not the person. A miss is information, never a telling-off. No exclamation marks in a row, no guilt about streaks.

Estimates are called estimates. A character's picture is called a memory aid, because it often isn't the real history.

## Pictures

- Gouache and ink, grainy edges, only the colours above. Every screen has one picture and it shows what the screen does.
- The black cat reacts: proud, sleepy, caught out, running. Lin, Bo, Mei, Tao, An and Kai are the people in the stories.
- Any Chinese in a picture must be correct and readable.
- Pictures sit on paper or orange. On green, small ones get a paper disc.
- Prompts are in `tools/art-prompts.md`.
