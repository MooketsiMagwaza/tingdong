"""Compare the hand-written units with the published HSK 3.0 list and flag out-of-order words."""
import json, re, sys, unicodedata, pathlib
here = pathlib.Path(__file__).parent
ref = {}
for lv in (1, 2):
    for w in json.load(open(sys.argv[1] + f'/newest{lv}.json')):
        ref[w['simplified']] = (lv, {f['transcriptions']['pinyin'].replace(' ', '').lower() for f in w['forms']})
seen, unit = {}, 0
for ln in (here / 'content/units.txt').read_text().splitlines():
    if ln.startswith('#'): unit = int(ln[1:].split('|')[0])
    elif '|' in ln:
        h, p, g = ln.split('|')
        if h in seen: print('DUPLICATE', h)
        seen[h] = unit
        lv = 1 if unit <= 15 else 2
        if h not in ref: print('NOT IN LIST', h); continue
        if ref[h][0] != lv: print('WRONG LEVEL', h, ref[h][0])
        if re.sub(r"[ '’]", '', p.lower()) not in ref[h][1]: print('pinyin differs', h, p, ref[h][1])
print('MISSING', [h for h in ref if h not in seen])
unit = 0
for ln in (here / 'content/units.txt').read_text().splitlines():
    if ln.startswith('#'): unit = int(ln[1:].split('|')[0])
    elif ln.startswith('>'):
        t = [x for x in ln[1:].split('=')[0].split() if not re.match(r'[，。？！]', x)]
        bad = [x for x in t if seen.get(x, 99) > unit]
        if bad: print('unit', unit, 'uses early:', bad, '|', ln[2:40])
print(len(seen), 'words')
