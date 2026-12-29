#!/usr/bin/env bash
# Downloads what is too big for Git and puts it where the build looks for it.
#   tools/fetch.sh          the speech engine and the speech model, about 180 MB
#   tools/fetch.sh engine   the speech engine only, enough to compile and test
#   tools/fetch.sh words    the sources of dict.tsv, only needed to rebuild it
set -euo pipefail
cd "$(dirname "$0")/.."
from=https://github.com/k2-fsa/sherpa-onnx/releases/download
model=sherpa-onnx-x-asr-480ms-streaming-zipformer-transducer-zh-en-punct-int8-2026-06-05
app=android/app
mkdir -p models

get() { # address, file, sha256
  if ! { [ -f "$2" ] && echo "$3  $2" | sha256sum -c --status; }; then
    curl -fL --retry 3 -o "$2.part" "$1"
    echo "$3  $2.part" | sha256sum -c --status || { echo "Wrong checksum: $1" >&2; exit 1; }
    mv "$2.part" "$2"
  fi
}
engine() {
  mkdir -p $app/libs
  get $from/v2.0.4/sherpa-onnx-static-link-onnxruntime-2.0.4.aar $app/libs/sherpa-onnx.aar 0a8a733aeec4da28f0a22375606ee1c7d8b9c7125babd707a9a0d4e3a3975087
}
speech() {
  local to=$app/src/main/assets/asr
  get $from/asr-models/$model.tar.bz2 models/$model.tar.bz2 fa5f63d618e5a01526e275a358bb7772e403f84808a4769fba52cffd8160bf74
  mkdir -p models/asr $to $app/src/debug/assets
  tar -xjf models/$model.tar.bz2 -C models/asr --strip-components=1
  cp models/asr/{encoder.int8.onnx,decoder.onnx,joiner.int8.onnx,tokens.txt} $to/
  cp models/asr/test_wavs/0.wav $app/src/debug/assets/test.wav
}
words() {
  curl -fL --retry 3 https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz | gunzip > models/cedict.txt
  curl -fL --retry 3 -o models/zh_freq.txt https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/zh_cn/zh_cn_50k.txt
}
case "${1:-all}" in
  all) engine; speech ;;
  engine) engine ;;
  words) words ;;
  *) echo "Usage: tools/fetch.sh [engine|words]" >&2; exit 1 ;;
esac
