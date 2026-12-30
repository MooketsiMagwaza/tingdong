# The course

The first half of Tingdong: Chinese from nothing to the end of HSK 2, a little at a time. A web app made for phones. The Android app carries it inside, and it also runs in a browser.

- **Path:** 25 units, 491 words, 150 steps. Each day has a short plan: cards, a lesson, five characters, tones, ten questions
- **Characters:** all 371, each with its parts, a memory hook, a recording and its stroke order. Trace it, then write it from memory
- **Flashcards:** Chinese first, English first or sound first, timed by [FSRS](https://github.com/open-spaced-repetition/ts-fsrs). New ones come in the order people say them most, and words saved from videos join in
- **Quizzes:** eleven kinds of question. The app keeps a chance of recall for every word and aims each question at it
- **Tones:** single syllables, words, pairs, tone changes and sounds that are easily confused
- **Practise:** speaking drills, hands-free listening, 13 stories, survival phrases, 39 grammar points, mistakes, mock exams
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

Everything taught lives in `tools/content/*.txt`. After an edit, `npm run content` rebuilds the data and the fonts, and says how many clips are new. It needs `uv`, the Noto CJK fonts and, for the syllables, a clone of Audio-CMN in `.notes/scratch/cmn/repo`.

New clips are made with `tools/open_voices.py`, on your own computer. It uses [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh), and has each clip written down again by the captions' speech model to catch the ones that went wrong. Words of one syllable are not made: a person says them.

## Where it comes from

| What | From | Licence |
|---|---|---|
| Word lists | [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary), checked against it | MIT |
| Example sentences | [Tatoeba](https://tatoeba.org), 554 checked one by one, each linked to its original | CC BY 2.0 FR |
| How often a word is said | [FrequencyWords](https://github.com/hermitdave/FrequencyWords), from film and television | CC BY-SA 4.0 |
| Recorded syllables | [Audio-CMN](https://github.com/hugolpz/audio-cmn) | CC BY-SA 4.0 |
| The other voices | [Kokoro 82M v1.1 zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) | Apache 2.0 |
| Picture books | [Global African Storybook Project](https://github.com/global-asp) | CC BY |
| Headlines | [Chinese Wikipedia](https://zh.wikipedia.org), fetched when the Library opens | CC BY-SA 4.0 |
| Footage | [Wikimedia Commons](https://commons.wikimedia.org), streamed | CC BY 3.0 |
| Stroke data | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) through [hanzi-writer](https://hanziwriter.org) | Arphic Public License |
