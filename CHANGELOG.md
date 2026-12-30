# Changelog

## Unreleased

### Course

- **The four tones** come before the first lesson: hear them, tell them apart, then say them. Nothing asks about tones before that.
- **Grammar, explained**: for each of the 40 patterns the shape of the sentence, the English under every word, why it is so, and the mistake beginners make. A page on how a Chinese sentence works comes first.
- **A row of marks** on the right of the path jumps to any unit.
- **Swipe**: words one after another with one thumb. Tap for the meaning, swipe up for the next, with or without a clock.
- **Your tones, checked**: say a word and see which syllable was off, and what it sounded like.
- **Out and about**: eight places where somebody talks to you and you answer.
- **Better tones in the sentences.** The computer voice was choosing some tones by itself, and the voices used most were bad at them. It is now given the exact tones, by voices picked for saying them well, and short lines are checked.
- **Word of the day** on the first page and as a widget for the phone's home screen.
- Every word says whether you hear a person or a computer, with links to people saying it.
- Most single words are now said by a person instead of a speech model. Everybody who talks keeps one voice.
- On a tablet the tabs stand at the side. On a laptop today's plan is beside the path, answers stand two by two, and a lesson fits a low window without scrolling. Buttons have smooth edges.

### While you watch

- **earlier** opens the lines that have gone by, to read or save. They are still only in memory.
- Pinyin or English you hid stays hidden the next time.
- No row begins with a comma any more.
- With large text the box gets wider, and a screen reader says each word with its pinyin.

### Words

- Pinyin is written as a textbook does it: *lǐbài'èr*, *Xī'ān*, *xīngqīsān*, *Máo Zédōng*.
- 3,588 more words have a meaning, 西安 among them.

### Pictures

- A new mark: a cat that listens with its eyes closed, round and calm. The app, the course and the website wear the same one.
- The dark green is gone. Amber, light green and pink are in its place, in the app and in every painting.
- Three animals keep you company: Mo the cat, Doubao the red panda and Dabai the goose. Tap them and they talk.
- Every picture is painted in one style, the same as the course. The flat noodle stall is gone.

### Smaller

- The speech model no longer comes inside the app. It is fetched once, in the background, over Wi-Fi unless you allow mobile data. It goes on by itself after a break, and can be paused, checked and repaired.
- A setup page explains each permission and why it is needed.

### Fixed

- On the welcome pages the button no longer covers the text, and the video page has its margins back.
- *What you know* gives no exam mark before there is enough to go on.
- Tapping an animal on the path no longer makes the page jump.
- The navigation buttons on the main screen can be seen.
- Mistakes in the course's own Chinese and its notes, found in a line by line check. Nine unsuitable sentences are gone.

### On the web

- The course in the browser asks before it saves its sounds for offline use.
- The home page follows one word through the app: met, written, heard in a video, and back as a card. Pictures and sheets slide in as you scroll.
- [A website](https://mooketsimagwaza.github.io/tingdong/) with a short lesson to try, characters to write, and these documents with a search.
- Three guides: learning with the course, using the captions, and what to do when something is wrong.

### The course

The Android app opens on it now, with the captions one tap away. Its working name Manman is gone.

- The day's plan puts reviews first, holds back new lessons when they pile up, and says how long it will take.
- A two-minute check finds where to begin if you know some Chinese.
- Sounds: what pinyin letters really say, in eight steps.
- Seeing, hearing and producing a word are tracked apart, and a miss brings its card back the next day.
- Pinyin fades from words you can read, and 不 and 一 are written the way they are said.
- Pairs, a minute of matching against the clock.
- The HSK 2 practice paper has the 2026 layout: 25 listening, 25 reading, 10 characters to write.
- Back closes what is open, a lesson goes on where you left it, and a saved copy can be restored.
- All 371 characters of HSK 1 and 2, with their parts, a memory hook, stroke order, and writing from memory.
- Quizzes with eleven kinds of question that follow what you know, and a list of what you got wrong.
- Tone training, speaking drills, hands-free listening, stories, survival phrases and a grammar guide.
- A library of free material: picture books, headlines, street footage and textbooks.
- A chart of every word by its chance of being remembered today.
- A word you save from a video comes back as a flashcard, with the line you heard it in.
- New words come in the order people say them most. The cards show how much of everyday speech you have met.
- "Say it again, please" and nine other lifelines from the first day.
- Culture: 96 paintings of food, festivals, places, everyday life, old stories, sayings and nature, each with its word and a short story.
- New voices, made with an open model, that may be passed on. Words of one syllable are said by a person.

## 0.1.0-alpha.1 Dida (29 December 2026)

Tingdong teaches Chinese: a course, and live captions over real videos. This first alpha holds the second half, the captions. The course runs as a web app of its own and [moves in next](ROADMAP.md).

The first version anyone else can look at. It works from start to finish on an Android 16 emulator and has not been on a real phone yet, so there is no download. Build it from source as the [README](README.md#install) says.

### While you watch

- Chinese appears in a floating box as it is spoken. Finished sentences get pinyin and English.
- Tap a word for its reading and meaning. Words from the HSK 1 and 2 course are in peach.
- Hide the pinyin or the English, pause, move the box, or shrink it to a dot.
- When an app refuses to share its sound, the box says so and offers the microphone.

### Words to learn

- Save a word or a whole line. The list is on the main screen, and **send** passes it to any app as text.

### Privacy

- Speech recognition, the dictionary and the translation run on the phone. Sound is never stored.
- A release build does not write what it hears to Android's log.

### Requirements

Android 12 or newer on 64-bit ARM, and a connection once for the English pack. The [roadmap](ROADMAP.md) says what comes before 0.1.0, and the [dev log](docs/DEVLOG.md) how it got here.
