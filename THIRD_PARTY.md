# Third-party work

| What | Where | Licence |
|---|---|---|
| [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 2.0.4, with ONNX Runtime | Speech engine, fetched by `tools/fetch.sh` | Apache 2.0, and MIT for ONNX Runtime |
| [X-ASR](https://github.com/Gilgamesh-J/X-ASR), 480 ms streaming model | Speech model, fetched by the app from [a release of its own](https://github.com/MooketsiMagwaza/tingdong/releases/tag/speech-model-1) | Apache 2.0 |
| [ML Kit translation](https://developers.google.com/ml-kit/language/translation) | The English | [Google's terms](https://developers.google.com/ml-kit/terms) |
| [CC-CEDICT](https://cc-cedict.org) | `dict.tsv`, shortened, with tone marks and one entry per word | CC BY-SA 4.0. `dict.tsv` is under the same licence |
| [FrequencyWords](https://github.com/hermitdave/FrequencyWords) | Word counts in `dict.tsv`, and which words the course teaches first | CC BY-SA 4.0 |
| [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand), with four letters added for pinyin, and [DM Serif Display](https://fonts.google.com/specimen/DM+Serif+Display) | The app and the pictures | SIL Open Font License 1.1, texts in [`design/`](design) |
| [Noto Serif SC and Noto Sans SC](https://github.com/notofonts/noto-cjk) | The course and the website, cut down to the characters in them | SIL Open Font License 1.1, text in [`site/public/fonts-OFL.txt`](site/public/fonts-OFL.txt) |
| [Instrument Sans](https://github.com/Instrument/instrument-sans) | The course and the website, through npm | SIL Open Font License 1.1 |
| [Hanzi Writer](https://github.com/chanind/hanzi-writer) | Drawing characters in the course and on the website | MIT |
| [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | The shape and stroke order of characters, in `course/public/strokes` and `site/public/strokes` | Arphic Public License, text beside them |
| [Audio-CMN](https://github.com/hugolpz/audio-cmn) by Chen Wang, Yue Tan, Nicolas Vion and Hugo Lopez | Nearly every recorded syllable and word, in `course/public/syllables`, `course/public/people` (made equally loud) and `site/public/say/ma3.mp3`. The shapes of the tones in `course/src/data/tones.json` were measured on them | CC BY-SA 4.0 |
| [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation-cmn), recorded with Lingua Libre | Ten words in `course/public/people`, made equally loud: [中国](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-Levi_Highway_(%E5%88%97%E7%BB%B4%E5%8A%B3%E5%BE%B7)-%E4%B8%AD%E5%9B%BD.wav) by Levi Highway (列维劳德) (CC0); [家人](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-Luilui6666-%E5%AE%B6%E4%BA%BA.wav), [开车](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-Luilui6666-%E5%BC%80%E8%BD%A6.wav), [红色](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-Luilui6666-%E7%BA%A2%E8%89%B2.wav), [绿茶](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-Luilui6666-%E7%BB%BF%E8%8C%B6.wav) by Luilui6666 (CC BY-SA 4.0); [星期天](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-Jouketou-%E6%98%9F%E6%9C%9F%E5%A4%A9.wav) by Jouketou (CC BY-SA 4.0); [哪儿](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-CanonNi-%E5%93%AA%E5%84%BF.wav), [出租车](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-CanonNi-%E5%87%BA%E7%A7%9F%E8%BD%A6.wav), [说话](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-CanonNi-%E8%AF%B4%E8%AF%9D.wav), [喂](https://commons.wikimedia.org/wiki/File:LL-Q9192_(cmn)-CanonNi-%E5%96%82.wav) by CanonNi (CC0) | CC0 and CC BY-SA 4.0, as named |
| [Kokoro 82M v1.1 zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) | Made the clips in `course/public/audio` and the others in `site/public/say` | Apache 2.0 |
| [Tatoeba](https://tatoeba.org) | 554 example sentences in the course, each linked to its original | CC BY 2.0 FR |
| [Global African Storybook Project](https://github.com/global-asp) | Picture books in the course, `course/public/library` | CC BY |
| [React](https://react.dev), [Motion](https://motion.dev), [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), [Vite](https://vite.dev) | The course, through npm | MIT |
| [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | Checking the word lists | MIT |
| [Astro](https://astro.build) | Builds the website | MIT |
| AndroidX, Kotlin, JUnit, Robolectric | Through Gradle | Each package's own. Versions are in `libs.versions.toml` |

The mark and the pictures were made for this project and are MIT like the code.
Douyin and RedNote are named only to say what Tingdong can be used with.
