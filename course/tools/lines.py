"""Collects every line a computer voice says, with the pinyin the course shows for it, for record.py.

Run it after build_content.py. It writes .notes/scratch/lines.json. A few exam lines have no pinyin in the course.
Theirs is put together from the words they are made of.
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
HAN = re.compile('[\u4e00-\u9fff]')
MARK = {',': '，', '.': '。', '?': '？', '!': '！', ':': '：'}
OTHERS = {'明': 'míng', '李': 'Lǐ', '李月': 'Lǐyuè', '王明': 'WángMíng', '杯': 'bēi', '分钟': 'fēnzhōng', '钟': 'zhōng', '国家': 'guójiā'}
shown = {}


def walk(o):
    if isinstance(o, list): return [walk(x) for x in o]
    if not isinstance(o, dict): return
    a, t, p = o.get('a'), o.get('t'), o.get('p')
    if isinstance(a, str) and re.fullmatch('[0-9a-f]{10}', a) and isinstance(p, (str, list)):
        if isinstance(t, list) and isinstance(p, list) and len(t) == len(p): shown[a] = (t, p)
        elif isinstance(p, str): shown.setdefault(a, ([o.get('h') or o.get('zh') or ''], [p]))
    for v in o.values(): walk(v)


def cut(text, known):
    """The longest known word first."""
    t = []
    while text:
        n = next((n for n in range(5, 0, -1) if text[:n] in known), 1)
        t.append(text[:n]); text = text[n:]
    return t, [known.get(x, x) for x in t]


names = json.loads((ROOT / '.notes/scratch/clips.json').read_text())
for f in ('content', 'more', 'scenes', 'culture'): walk(json.loads((ROOT / f'src/data/{f}.json').read_text()))
known = {**OTHERS, **{h: w['p'] for h, w in json.loads((ROOT / 'src/data/content.json').read_text())['words'].items()}}
for t, p in shown.values():
    for a, b in zip(t, p):
        if HAN.match(a) and len(a) < 5 and ' ' not in b: known.setdefault(a, b)
lines, guessed = {}, 0
for key, (text, who) in names.items():
    if who == 'en': continue
    t, p = shown.get(key, ([], []))
    own = ''.join(t) == text
    if not own: t, p = cut(text, known); guessed += 1
    elif len(t) == 1 and re.search('[ ,，]', p[0].strip()):  # a whole line in one string
        p = re.findall(r'[^\s,，.。?？!！:：]+|[,，.。?？!！:：]', p[0])
        t = [MARK.get(x, x) if re.match('[,，.。?？!！:：]', x) else 'x' for x in p]
        if text[-1] in '。？！' and t[-1] == 'x': t.append(text[-1]); p.append(text[-1])
    lines[key] = dict(text=text, t=t, p=p, who=who, shown=own)
(ROOT / '.notes/scratch/lines.json').write_text(json.dumps(lines, ensure_ascii=False))
print(len(lines), 'lines,', guessed, 'with pinyin worked out here')
