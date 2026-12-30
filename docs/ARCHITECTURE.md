# Architecture

Two halves in one Android app. The course is a web app, in [`course/`](../course), that also runs in a browser. The captions are native, in `android/`.

## The course

| Folder | What |
|---|---|
| `course/tools/content` | Everything it teaches, as text files |
| `course/tools/build_content.py` | Turns them into data and fonts, and complains about words that are used before they are taught |
| `course/src` | The screens. `mind.ts` guesses what you know, `lesson.ts` makes questions out of it, `store.ts` keeps your progress on the device |
| `course/public` | Clips, recorded syllables, paintings, strokes and picture books |

`tools/course.sh` builds it into the app's own files. `Course.kt` serves those to a WebView under an address that never leaves the phone, and answers four requests from the page: which words were saved in the captions, open the captions, say this word, share this file. [Why a WebView](decisions/05-the-course-in-a-web-view.md).

A word saved while watching goes to `saved.json` with the line it was heard in. The course reads that when it comes to the front, and makes a flashcard of what is new.

## The captions

Sound goes in at one end and words come out at the other, all in one process.

| File | Job |
|---|---|
| `MainActivity` | The course, the captions' own screen, and asking for three permissions in the right order |
| `ListenService` | Hears, recognises and translates. Runs in the foreground, so Android keeps it alive over other apps |
| `Text` | The dictionary, splitting Chinese into words, and cutting speech into sentences |
| `Live` | What is on screen now, and the saved list. Both screens read from it |
| `Overlay` | The floating box, a window above every app |
| `Model` | Fetches the speech model once, and goes on after a cut |
| `Course` | Shows the course and answers it |
| `TestVideoActivity` | Debug builds only: a stand-in video app, which can also refuse to be heard |

## From sound to a line

```mermaid
sequenceDiagram
  participant V as Video app
  participant L as ListenService
  participant A as Speech model
  participant D as Dictionary
  participant T as Translator
  participant B as Box
  V->>L: a tenth of a second of sound
  L->>A: 16 kHz, one channel
  A->>L: all text so far
  L->>B: the unfinished end, in grey
  L->>D: a finished sentence
  D->>B: words with pinyin
  L->>T: the same sentence
  T->>B: English, when it is ready
```

**Sentences do not wait for silence.** People in short videos hardly pause. The recogniser returns the whole text since the last pause, and `Sentences` takes a piece off as soon as
a full stop or question mark has something after it. A long stretch without one is cut at a comma.

**Words are found by how common they are.** Chinese has no spaces. `Dict.split` tries every way to divide a sentence into dictionary words of up to six characters and keeps the likeliest, using word counts from film
and television subtitles.

**Silence means one of two things.** Nobody is talking, or the app refuses to be heard, which Android passes on as perfect silence. Five seconds of it while Android says that something is playing
counts as a refusal, and the box offers the microphone. After three silent seconds the speech model rests.

## The dictionary

`tools/build_dict.py` makes `dict.tsv` from CC-CEDICT, the subtitle counts and the word list of the course. One line is a word, its pinyin, a short meaning, its count and its level. Where a word has more than one
reading, the everyday one is kept. It is in the repository, so building the app does not need the sources.
