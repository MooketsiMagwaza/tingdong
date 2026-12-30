# The course

The first half of Tingdong: Chinese from nothing to the end of HSK 2, a little at a time. A web app made for phones. The Android app carries it inside, and it also runs in a browser.

- **Path:** 25 units, 491 words, 150 steps. Each day has a short plan: cards, a lesson, five characters, tones, ten questions
- **Characters:** all 371, each with its parts, a memory hook, a recording and its stroke order. Trace it, then write it from memory
- **Flashcards:** Chinese first, English first or sound first, timed by [FSRS](https://github.com/open-spaced-repetition/ts-fsrs). New ones come in the order people say them most, and words saved from videos join in
- **Quizzes:** eleven kinds of question. The app keeps a chance of recall for every word and aims each question at it
- **Tones:** single syllables, words, pairs, tone changes and sounds that are easily confused
- **Practise:** speaking drills, hands-free listening, 13 stories, survival phrases, 40 grammar points, mistakes, mock exams
- **Culture:** 96 paintings of food, festivals, places, everyday life, old stories, sayings and nature, each with its word and a short story
- **Library:** picture books read aloud, the day's Chinese headlines, filmed street scenes, open textbooks
- **You:** what you know, what you mix up, study days and an estimated finish date

How it looks and moves is written down in [design/DESIGN.md](design/DESIGN.md).

## Run

```sh
npm install
npm run dev
npm run build && npm run preview
npm test
```

Open `/?sample` to see it with a made-up learner. That never touches saved progress. `tools/course.sh` in the folder above builds it into the Android app.

## Content

Everything taught lives in `tools/content/*.txt`. After an edit, `npm run content` rebuilds the data and the fonts, and says how many clips are new. It needs `uv`, the Noto CJK fonts and, for the recorded syllables and words, a clone of Audio-CMN in `.notes/scratch/cmn/repo`.

Most single words are recordings of a person. The sentences are made on your own computer with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh):

- `tools/lines.py` collects them with their pinyin.
- `tools/spoken.py` turns the pinyin into the tones people say, such as *hén hǎo* for 很好.
- `tools/record.py` gives the voice exactly those sounds. Left to itself it reads character by character and gets some wrong. The captions' speech model then writes each clip down again, and the tones of short ones are heard by the course's own check. What went wrong is said again.

`tools/open_voices.py` is only for the English lines.

## Tones

`src/tone.ts` follows the pitch of a recording and holds each syllable against the shape of the four tones. The shapes come from recordings of a person, measured by `tools/tone_shapes.mjs`, which also tests them on 330 words it did not learn from and on a second voice:

| First time it hears the voice | Right tones accepted | Wrong tones caught |
|---|---|---|
| New words | 94.4% | 81.8% |
| New words, another speaker (single syllables) | 93.1% | 79.3% |

A wrong tone here is a right recording held against another tone. How it does with learners has not been measured. Both speakers sound clear and recorded in quiet, so expect less in a noisy room.

## Where it comes from

| What | From | Licence |
|---|---|---|
| Word lists | [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary), checked against it | MIT |
| Example sentences | [Tatoeba](https://tatoeba.org), 545 checked one by one, each linked to its original | CC BY 2.0 FR |
| How often a word is said | [FrequencyWords](https://github.com/hermitdave/FrequencyWords), from film and television | CC BY-SA 4.0 |
| Recorded syllables and words | [Audio-CMN](https://github.com/hugolpz/audio-cmn) | CC BY-SA 4.0 |
| Ten more words | [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-cmn), named in `THIRD_PARTY.md` | CC0, CC BY-SA 4.0 |
| The other voices | [Kokoro 82M v1.1 zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) | Apache 2.0 |
| Picture books | [Global African Storybook Project](https://github.com/global-asp) | CC BY |
| Headlines | [Chinese Wikipedia](https://zh.wikipedia.org), fetched when the Library opens | CC BY-SA 4.0 |
| Footage | [Wikimedia Commons](https://commons.wikimedia.org), streamed | CC BY 3.0 |
| Stroke data | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) through [hanzi-writer](https://hanziwriter.org) | Arphic Public License |
