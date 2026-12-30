# Third-party work

| What | Where | Licence |
|---|---|---|
| [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 2.0.4, with ONNX Runtime | Speech engine, fetched by `tools/fetch.sh` | Apache 2.0, and MIT for ONNX Runtime |
| [X-ASR](https://github.com/Gilgamesh-J/X-ASR), 480 ms streaming model | Speech model, fetched by the app from [a release of its own](https://github.com/MooketsiMagwaza/tingdong/releases/tag/speech-model-1) | Apache 2.0 |
| [ML Kit translation](https://developers.google.com/ml-kit/language/translation) | The English | [Google's terms](https://developers.google.com/ml-kit/terms) |
| [CC-CEDICT](https://cc-cedict.org) | `dict.tsv`, shortened, with tone marks and one entry per word | CC BY-SA 4.0. `dict.tsv` is under the same licence |
| [FrequencyWords](https://github.com/hermitdave/FrequencyWords) | Word counts in `dict.tsv` | CC BY-SA 4.0 |
| [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) and [DM Serif Display](https://fonts.google.com/specimen/DM+Serif+Display) | The app and the pictures | SIL Open Font License 1.1, texts in [`design/`](design) |
| [Noto Serif SC](https://github.com/notofonts/noto-cjk) | The website, cut down to the characters on it | SIL Open Font License 1.1, text in [`site/public/fonts-OFL.txt`](site/public/fonts-OFL.txt) |
| [Instrument Sans](https://github.com/Instrument/instrument-sans) | The website, through npm | SIL Open Font License 1.1 |
| [Hanzi Writer](https://github.com/chanind/hanzi-writer) | Drawing characters on the website | MIT |
| [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | The shape and stroke order of six characters, in `site/public/strokes` | Arphic Public License, text beside them |
| [Audio-CMN](https://github.com/hugolpz/audio-cmn) by Chen Wang | One recorded syllable, `site/public/say/ma3.mp3` | CC BY-SA 4.0 |
| [Kokoro 82M v1.1 zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) | Made the other clips in `site/public/say` | Apache 2.0 |
| [Astro](https://astro.build) | Builds the website | MIT |
| AndroidX, Kotlin, JUnit, Robolectric | Through Gradle | Each package's own. Versions are in `libs.versions.toml` |

The mark and the pictures were made for this project and are MIT like the code. The pictures were painted with an image generator, to one brief.
Douyin and RedNote are named only to say what Tingdong can be used with.
