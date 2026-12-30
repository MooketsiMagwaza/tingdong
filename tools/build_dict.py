"""Builds the app's dictionary: word, pinyin, short meaning, spoken frequency, Manman level.

Sources: CC-CEDICT (CC BY-SA 4.0), hermitdave/FrequencyWords subtitle counts, and the Manman course."""
import json, pathlib, re, unicodedata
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

def join(syllables, plain=False):
    """Writes syllables the way a textbook does: Xī'ān, Máo Zédōng, xīngqīsān."""
    out = ''
    for x in syllables:
        x = mark(x)
        if plain: x = x.lower()
        if out and x[0].isupper(): out += ' '
        elif out and unicodedata.normalize('NFD', x)[0] in 'aeo': out += "'"
        out += x
    return out
def tidy(g):
    """陝西省|陕西省[Shan3 xi1 Sheng3] becomes 陕西省."""
    return re.sub(r'(?:[^\s|(]+\|)?([\u4e00-\u9fff]+)\[[^\]]*\]', r'\1', g)[:90]
DAY = re.compile(r'(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|January|February|March|April|May|June|July|August|September|October|November|December')

freq = {}
for l in (R / 'models/zh_freq.txt').read_text().splitlines():
    p = l.split()
    if len(p) == 2: freq[p[0]] = int(p[1])
course = json.loads((MAN / 'src/data/content.json').read_text())['words'] if MAN.exists() else {}
best, points = {}, {}
for l in (R / 'models/cedict.txt').read_text().splitlines():
    m = re.match(r'(\S+) (\S+) \[([^\]]*)\] /(.*)/', l)
    if not m: continue
    w, py, g = m[2], m[3], m[4].split('/')
    if not re.fullmatch('[\u4e00-\u9fff]+', w) or len(w) > 6: continue
    see = next((t[1] for x in g if (t := re.match(r'see (?:\S+\|)?([\u4e00-\u9fff]+)(?:\[|$)', x))), None)
    g = [x for x in g if not x.startswith(('CL:', 'see ', 'variant of', 'old variant', 'also pr.', 'Taiwan pr.', 'also written'))]
    if not g:
        if see and see != w: points.setdefault(w, (see, py))
        continue
    # Names and rare readings lose to everyday ones.
    usual = ''.join(x[0] for x in pinyin(w, style=Style.TONE3, neutral_tone_with_five=True))
    score = (g[0].startswith('used in'), py.replace(' ', '').replace('u:', 'v') != usual if len(w) == 1 else False, py[0].isupper(), g[0].startswith(('surname', '(bound', '(literary', '(archaic')), -len(g))
    if w not in best or score < best[w][0]: best[w] = (score, join(py.split(), plain=bool(DAY.match(g[0])) and w[-1] in '月一二三四五六日天'), tidy('; '.join(g[:3])))
# 西安 only says "see 西安市", so it takes the meaning from there.
gained = 0
for w, (to, py) in points.items():
    if w not in best and to in best: best[w] = (None, join(py.split()), best[to][2]); gained += 1
print(gained, 'words took their meaning from the one they point to')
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
for w in ('听', '离', '都', '还', '网红', '种草', '长', '行', '得', '姐妹', '宝宝', '绝绝子', '西安', '礼拜二', '星期三', '女儿', '一月', '毛泽东'): print(next((r for r in rows if r[0] == w), (w, 'missing')))
