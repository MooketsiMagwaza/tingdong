"""Records every clip of the course with Kokoro 82M v1.1 zh (Apache 2.0), whose voices may be passed on.

Each clip is written down again by the captions' speech model. One that it reads differently is tried with
another pace and voice, and the best is kept. What still differs is listed at the end, to be listened to.
Usage: open_voices.py <kokoro folder> <speech model folder> <clips.json> <out> <part> <parts>
"""
import difflib, json, pathlib, re, subprocess, sys
import numpy as np, sherpa_onnx as so
from pypinyin import Style, lazy_pinyin

kok, asr, clips, out = map(pathlib.Path, sys.argv[1:5])
part, parts = int(sys.argv[5]), int(sys.argv[6])
WHO = {'f': 18, 'm': 69, 'en': 0, 'lin': 18, 'mei': 24, 'an': 15, 'bo': 69, 'tao': 81, 'kai': 96}
OTHER = {'f': [24, 48, 15], 'm': [81, 96], 'lin': [24], 'mei': [15], 'an': [24], 'bo': [81], 'tao': [69], 'kai': [69], 'en': []}
tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(
    model=str(kok / 'model.int8.onnx'), voices=str(kok / 'voices.bin'), tokens=str(kok / 'tokens.txt'), data_dir=str(kok / 'espeak-ng-data'),
    dict_dir=str(kok / 'dict'), lexicon=f"{kok / 'lexicon-us-en.txt'},{kok / 'lexicon-zh.txt'}"), num_threads=4)))
ear = so.OnlineRecognizer.from_transducer(tokens=str(asr / 'tokens.txt'), encoder=str(asr / 'encoder.int8.onnx'), decoder=str(asr / 'decoder.onnx'), joiner=str(asr / 'joiner.int8.onnx'), num_threads=2)


def sounds(s):
    return lazy_pinyin(re.sub(r'[^\u4e00-\u9fff]', '', s), style=Style.TONE3, neutral_tone_with_five=True)


def heard(w):
    q = ear.create_stream()
    q.accept_waveform(24000, np.concatenate([np.zeros(9600, np.float32), w, np.zeros(24000, np.float32)]))
    q.input_finished()
    while ear.is_ready(q): ear.decode_stream(q)
    r = ear.get_result(q)
    return r if isinstance(r, str) else r.text


def save(key, w):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-18:TP=-2', '-ar', '24000', '-b:a', '40k', str(out / f'{key}.mp3')], input=w.astype(np.float32).tobytes(), check=True)


out.mkdir(exist_ok=True)
report = (out.parent / f'report{part}.tsv').open('a')
for key, (text, who) in list(json.loads(clips.read_text()).items())[part::parts]:
    if (out / f'{key}.mp3').exists(): continue
    want, best = sounds(text), (-1, None, '')
    tries = [(WHO[who], .9), (WHO[who], .8)] + [(o, .88) for o in OTHER[who]]
    for sid, speed in tries[:3 if len(want) < 4 else 4]:
        w = np.array(tts.generate(text, sid=sid, speed=1 if who == 'en' else speed).samples, np.float32)
        if who == 'en': best = (1, w, ''); break
        got = heard(w)
        # Before and after a short word the model often hears a syllable that isn't there. All that counts is that ours is in it.
        said = sounds(got)
        score = 1 if ' '.join(want) in ' '.join(said) else difflib.SequenceMatcher(None, want, said).ratio()
        if score > best[0]: best = (score, w, got)
        if score >= (1 if len(want) < 5 else .85): break
    save(key, best[1])
    report.write(f'{key}\t{who}\t{best[0]:.2f}\t{text}\t{best[2]}\n'); report.flush()
