# 3. The speech model stays out of Git and out of the app

**Decided:** the speech engine is fetched for the build by `tools/fetch.sh`. The speech model, 170 MB, is fetched by the app itself the first time, from [a release of this repository](https://github.com/MooketsiMagwaza/tingdong/releases/tag/speech-model-1). Both have a fixed version and checksum. The dictionary, 7 MB of text, is in the repository.

GitHub refuses files over 100 MB, and nobody reading the code needs the model. At first it was put into the app at build time, which made every update a download of 250 MB for a model that had not changed.

A download on a phone gets cut off, so what has arrived is kept and the rest is asked for. A file gets its name only when its checksum is right. The model lies in the folder that Android leaves out of backups: a backup may be 25 MB, and one that is bigger is dropped as a whole, saved words included.

**The price:** the captions need the internet once before they work. The release must stay where it is for as long as somebody has a version that asks for it.
