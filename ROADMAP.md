# Roadmap

Ticked means built and seen working. What has to be tried on a real phone has a box of its own. There are no dates: this is made in spare hours, and a milestone is done when its boxes are.

## 0.1 Dida

The first release. [How versions are named](docs/VERSIONS.md).

**Hear and write**
- [x] The sound of another app, written down as it is spoken
- [x] Notice when an app refuses, and offer the microphone
- [ ] Douyin and RedNote themselves, on a real phone
- [ ] Speech heard through the microphone

**Read**
- [x] Pinyin, English, and the meaning of a tapped word
- [x] Hide either one, pause, move, shrink
- [ ] Pinyin written the way a textbook does: *Xī'ān* with its apostrophe, *xīngqīsān* without a capital
- [ ] No line that begins with a comma

**Keep**
- [x] Save words and lines, and send them to another app

**Shipping**
- [x] Every change is built and tested on GitHub
- [ ] Speed, heat and battery over half an hour on a Galaxy S23
- [ ] A signing key and the first download

## 0.2 Guagua: easier to live with

- [ ] Remember which of pinyin and English was hidden
- [ ] Look back at the lines that have gone by
- [ ] Usable with a screen reader and large text
- [ ] A smaller app that fetches its speech model on first start

## 0.3 Haha: better English

- [ ] Try a stronger translator that still runs on the phone, and compare both on the same lines
- [ ] Common slang from short videos

## 0.4 Huahua: learning from it

- [ ] Send saved words to flashcards
- [ ] Say how much of a video you knew

## Later

- [ ] The laptop, for videos in a browser
- [ ] Traditional characters

## Not planned

- Sending the sound to a server, even for better results. See [decision 1](docs/decisions/01-on-the-phone.md).
- Saving or downloading the videos.
- iPhone. It does not let one app listen to another and float over it like this.
