"""Records every sentence of the course that no person has read, with Kokoro 82M v1.1 zh (Apache 2.0).

The voice is given exact sounds and tones, made from the course's own pinyin by spoken.py. Then each clip is
written down again by the captions' speech model, and the tones of short ones are heard by the course's own check.
A clip that either gets wrong is said again at another pace, and the best one stays.
Usage: record.py <kokoro folder> <speech model folder> <clips.json> <out> <part> <parts>
clips.json holds {name: {text, t: words, p: their pinyin, who: speaker, shown: whether the pinyin is the course's own}}
"""
import collections, difflib, json, pathlib, re, subprocess, sys, tempfile
import numpy as np, onnxruntime as ort, sherpa_onnx as so
from pypinyin import Style, lazy_pinyin
import spoken as sp

kok, asr, clips, out = map(pathlib.Path, sys.argv[1:5])
part, parts = int(sys.argv[5]), int(sys.argv[6])
# Of the hundred voices in the model these say the tones best, by the course's own check. Most of the others don't.
WHO = {'f': 46, 'm': 93, 'lin': 46, 'mei': 17, 'an': 13, 'bo': 93, 'tao': 60, 'kai': 71}

# Which signs stand for which syllable, learned from the one-character words of the voice's dictionary.
seen = collections.defaultdict(collections.Counter)
for line in (kok / 'lexicon-zh.txt').open():
    h, *ph = line.split()
    if len(h) == 1: seen[lazy_pinyin(h)[0].replace('ü', 'v')][tuple(ph[:-1])] += 1
SIGNS = {k: c.most_common(1)[0][0] for k, c in seen.items()}
SIGNS['shei'] = (SIGNS['shi'][0], SIGNS['fei'][-1])
sp.KNOWN |= set(SIGNS)
IDS = {l.rstrip('\n').rsplit(' ', 1)[0]: int(l.rsplit(' ', 1)[1]) for l in (kok / 'tokens.txt').open()}


def signs(words):
    s = []
    for w in words:
        if isinstance(w, str): s.append(w); continue
        if s and s[-1] not in ',.?!:;…—': s.append('/')
        for i, (syl, tone) in enumerate(w):
            if syl == 'r': continue
            r = i + 1 < len(w) and w[i + 1][0] == 'r'
            s += ['ㄓ', 'ㄦ', str(tone)] if r and syl == 'zhe' else [*SIGNS[syl], *(['R'] if r else []), str(tone)]
    return s


run = ort.SessionOptions(); run.intra_op_num_threads = 4
tts = ort.InferenceSession(str(kok / 'model.int8.onnx'), run)
voices = np.fromfile(kok / 'voices.bin', np.float32).reshape(-1, 510, 1, 256)
ear = so.OnlineRecognizer.from_transducer(tokens=str(asr / 'tokens.txt'), encoder=str(asr / 'encoder.int8.onnx'), decoder=str(asr / 'decoder.onnx'), joiner=str(asr / 'joiner.int8.onnx'), num_threads=2)


def say(s, sid, speed):
    ids = [IDS[x] for x in s]
    w = tts.run(None, {'tokens': np.array([[0, *ids, 0]], np.int64), 'style': voices[sid][len(ids)], 'speed': np.array([speed], np.float32)})[0]
    loud = np.flatnonzero(np.abs(w) > .01)
    return w[max(0, loud[0] - 1200):loud[-1] + 3600] if len(loud) else w


def heard(w):
    q = ear.create_stream()
    q.accept_waveform(24000, np.concatenate([np.zeros(9600, np.float32), w, np.zeros(24000, np.float32)]))
    q.input_finished()
    while ear.is_ready(q): ear.decode_stream(q)
    r = ear.get_result(q)
    return r if isinstance(r, str) else r.text


check = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', str(pathlib.Path(__file__).with_name('tones_heard.mjs'))], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
raw = tempfile.NamedTemporaryFile(suffix='.f32')


def tones_off(w, tones):
    n = int(len(w) * 2 / 3)
    np.interp(np.arange(n) * 1.5, np.arange(len(w)), w).astype(np.float32).tofile(raw.name)
    check.stdin.write(json.dumps(dict(f=raw.name, t=tones)) + '\n'); check.stdin.flush()
    return float(check.stdout.readline())


def plain(s): return lazy_pinyin(re.sub(r'[^\u4e00-\u9fff]', '', s), style=Style.NORMAL)


if __name__ == '__main__':
    out.mkdir(exist_ok=True)
    report = (out.parent / f'record{part}.tsv').open('w')
    for key, c in list(json.loads(clips.read_text()).items())[part::parts]:
        words = sp.spoken(c['t'], c['p'], c['shown'])
        s, text = signs(words), c['text']
        if s[-1] not in '.?!': s.append('.')
        want, best = plain(text), (-1e9, None, '', 0, 0)
        tones = [int(x) for x in s if x in '12345']
        for speed in (.9, .85, .95, .8, 1.0, .75, 1.05):
            w = say(s, WHO[c['who']], speed)
            got = heard(w); said = plain(got)
            score = 1 if ' '.join(want) in ' '.join(said) else difflib.SequenceMatcher(None, want, said).ratio()
            off = tones_off(w, tones) if len(tones) < 7 else 0  # over a whole sentence the voice sinks too far to tell
            if score * 40 - off > best[0]: best = (score * 40 - off, w, got, score, off)
            if score >= (1 if len(want) < 5 else .85) and off == 0: break
        if (out / f'{key}.mp3').exists(): (out / f'{key}.mp3').unlink()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-18:TP=-2', '-ar', '24000', '-b:a', '40k', str(out / f'{key}.mp3')], input=best[1].astype(np.float32).tobytes(), check=True)
        report.write(f"{key}\t{best[3]:.2f}\t{best[4]:.0f}\t{text}\t{best[2]}\t{''.join(s)}\n"); report.flush()
