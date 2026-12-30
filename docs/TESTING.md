# Testing

`tools/fetch.sh` once, then from `android/`:

| Command | Covers |
|---|---|
| `./gradlew :app:testDebugUnitTest` | Splitting words, pinyin, cutting sentences, and pictures of every screen, with real taps on a word and on shrink |
| `./gradlew :app:lintDebug` | Android lint |
| `./gradlew :app:assembleRelease` | That a release builds |

The screens are drawn to `android/app/build/screens`. Look at them after any change you can see. `tools/pictures.sh` makes the pictures in the README from the same files.

## With sound

A debug build has a stand-in video app that plays a short clip of mixed Chinese and English from the speech model's own examples. Fetch it with `tools/fetch.sh sample`, install a debug build, start listening and run:

```sh
adb shell am start -n dev.tingdong/.TestVideoActivity                    # lets itself be heard
adb shell am start --ez block true -n dev.tingdong/.TestVideoActivity    # refuses
adb logcat -s Tingdong
```

## Before a release

Some things only a device shows. Write the commit, the device, its Android version and the result in the issue.

- [ ] Install the **release** build and open it
- [ ] Start from nothing: all three permissions, in order, and once refusing each
- [ ] Hear the stand-in, then Douyin and RedNote
- [ ] The refusing stand-in brings up the microphone, and speech through it is written down
- [ ] Tap a word, save it, save a line, send the list, remove one
- [ ] Drag the box, shrink it, open it, scroll the video under it
- [ ] Stop from the box, from the notification, and by ending the screen share
- [ ] The first start without a connection says what to do
- [ ] The log of a release build holds none of what was said

## Done so far

| Date | Build | Device | Result |
|---|---|---|---|
| 29 December 2026 | 0.1.0-alpha.1, debug | Emulator, Android 16 | Heard and wrote the stand-in, translated it, looked up and saved. The refusing stand-in brought up the microphone, and switching to it worked, but the emulator has no sound to give it. Shrank, opened, stopped |
| 29 December 2026 | 0.1.0-alpha.1, release | Emulator, Android 16 | Opened, loaded the speech model and showed the box. 328 MB of memory while listening |
| 30 December 2026 | after 0.1.0-alpha.1, debug | Emulator, Android 16 | Buttons and gestures on the main screen. Heard the stand-in, looked back at earlier lines while paused, and hidden pinyin was remembered. The words and buttons were in the accessibility tree, but TalkBack itself was not tried |
| 30 December 2026 | after 0.1.0-alpha.1, with the course | Emulator, Android 16 | Opened on the course. A word saved in the captions became a card that was due, with its line. Captions and back. Progress was still there after installing over it |

## The release build

A release leaves out code that nothing seems to use, and gets that wrong now and then: the first one crashed because Google's translator looks for its parts by name. So the release itself has to be started before it goes out. From an empty phone: fetch the model, cut the connection halfway and go on, start listening, and see a sentence arrive with its English. Last done on 30 December 2026 on the Android 16 emulator.
