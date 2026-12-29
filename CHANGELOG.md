# Changelog

## 0.1.0-alpha.1 Dida (29 December 2026)

The first version anyone else can look at. It works from start to finish on an Android 16 emulator and has not been on a real phone yet, so there is no download. Build it from source as the [README](README.md#install) says.

### While you watch

- Chinese appears in a floating box as it is spoken. Finished sentences get pinyin and English.
- Tap a word for its reading and meaning. Words from the HSK 1 and 2 course are in peach.
- Hide the pinyin or the English, pause, move the box, or shrink it to a dot.
- When an app refuses to share its sound, the box says so and offers the microphone.

### What you keep

- Save a word or a whole line. The list is on the main screen, and **send** passes it to any app as text.

### Privacy

- Speech recognition, the dictionary and the translation run on the phone. Sound is never stored.
- A release build does not write what it hears to Android's log.

### Requirements

Android 12 or newer on 64-bit ARM, and a connection once for the English pack. The [roadmap](ROADMAP.md) says what comes before 0.1.0, and the [dev log](docs/DEVLOG.md) how it got here.
