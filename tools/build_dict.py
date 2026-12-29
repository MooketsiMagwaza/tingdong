"""Builds the app's dictionary: word, pinyin, short meaning, spoken frequency, Manman level.

Sources: CC-CEDICT (CC BY-SA 4.0), hermitdave/FrequencyWords subtitle counts, and the Manman course."""
import json, pathlib, re
from pypinyin import pinyin, Style

R = pathlib.Path(__file__).parent.parent
MAN = R.parent / 'manman'
TONE = {'a': 'āáǎà', 'e': 'ēéěè', 'i': 'īíǐì', 'o': 'ōóǒò', 'u': 'ūúǔù', 'ü': 'ǖǘǚǜ'}

def mark(s):
    s = s.replace('u:', 'ü').replace('v', 'ü')
    if not s[-1:].isdigit(): return s
    t, s = int(s[-1]), s[:-1]
    if t not in (1, 2, 3, 4): return s
    low = s.lower()
    i = low.find('a') if 'a' in low else low.find('e') if 'e' in low else low.find('ou') if 'ou' in low else max((low.rfind(c) for c in 'iouü'), default=-1)
    if i < 0: return s
    m = TONE[low[i]][t - 1]
    return s[:i] + (m.upper() if s[i].isupper() else m) + s[i + 1:]

freq = {}
for l in (R / 'models/zh_freq.txt').read_text().splitlines():
    p = l.split()
    if len(p) == 2: freq[p[0]] = int(p[1])
course = json.loads((MAN / 'src/data/content.json').read_text())['words'] if MAN.exists() else {}
best = {}
for l in (R / 'models/cedict.txt').read_text().splitlines():
    m = re.match(r'(\S+) (\S+) \[([^\]]*)\] /(.*)/', l)
    if not m: continue
    w, py, g = m[2], m[3], m[4].split('/')
    if not re.fullmatch('[\u4e00-\u9fff]+', w) or len(w) > 6: continue
    g = [x for x in g if not x.startswith(('CL:', 'see ', 'variant of', 'old variant', 'also pr.', 'Taiwan pr.', 'also written'))]
    if not g: continue
    # Names and rare readings lose to everyday ones.
    usual = ''.join(x[0] for x in pinyin(w, style=Style.TONE3, neutral_tone_with_five=True))
    score = (g[0].startswith('used in'), py.replace(' ', '').replace('u:', 'v') != usual if len(w) == 1 else False, py[0].isupper(), g[0].startswith(('surname', '(bound', '(literary', '(archaic')), -len(g))
    if w not in best or score < best[w][0]: best[w] = (score, ''.join(mark(x) for x in py.split()), '; '.join(g[:3])[:90])
rows = []
for w, (_, py, g) in best.items():
    c = course.get(w)
    if c: py, g = c['p'], c['g']
    if len(w) > 4 and w not in freq: continue
    rows.append((w, py.replace('\t', ' '), g.replace('\t', ' '), freq.get(w, 0), c['l'] if c else 0))
rows += [(w, c['p'], c['g'], freq.get(w, 0), c['l']) for w, c in course.items() if w not in best]
rows.sort(key=lambda r: -r[3])
out = R / 'android/app/src/main/assets/dict.tsv'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text('\n'.join('\t'.join(map(str, r)) for r in rows))
print(len(rows), 'words', out.stat().st_size // 1000, 'KB'); print(*rows[:8], sep='\n')
for w in ('听', '离', '都', '还', '网红', '种草', '长', '行', '得', '姐妹', '宝宝', '绝绝子'): print(next((r for r in rows if r[0] == w), (w, 'missing')))
