# 3. The speech model stays out of Git

**Decided:** the speech engine and model, about 180 MB to download, are fetched by `tools/fetch.sh` with a fixed version and checksum. The dictionary, 7 MB of text, is in the repository.

GitHub refuses files over 100 MB, and nobody reading the code needs the model. With checksums everyone still builds from the same files.

**The price:** one more step before the first build. Without the model the app builds, but cannot listen.
