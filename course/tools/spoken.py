"""Turns the course's own pinyin into the sounds a voice should make, tone by tone.

A speech model left to itself looks characters up one by one: it reads 很长 as "hěn zhǎng" and never lets
one low tone lift another. So it is not asked. Every syllable and its tone come from the pinyin a learner sees,
with the changes people make when they speak:
- two low tones in a row: the first one rises (很好, hén hǎo)
- 不 rises before a falling tone, 一 rises before a falling one and falls before the others. The course's pinyin
  is written that way already, so this is only worked out for lines that have none.
"""
import re, unicodedata

MARK = {'\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4}
STOP = {'，': ',', '。': '.', '？': '?', '！': '!', '、': ',', '：': ':', '；': ';', '…': '…', '—': '—'}


def syllables(word):
    """'xuésheng' -> [('xue', 2), ('sheng', 5)]. A final r on its own, as in nǎr, comes back as ('r', 0)."""
    flat, tones = '', []
    for ch in unicodedata.normalize('NFD', word.lower().replace('ü', 'v').replace('ǖ', 'v̄').replace('ǘ', 'v́').replace('ǚ', 'v̌').replace('ǜ', 'v̀')):
        if ch in MARK: tones[-1] = MARK[ch]
        elif ch.isalpha() or ch in "'’": flat += ch; tones.append(0)
    out, i = [], 0
    def split(at):
        while at < len(flat) and flat[at] in "'’": at += 1
        if at == len(flat): return []
        for n in range(min(6, len(flat) - at), 0, -1):  # the longest syllable that leaves a rest which can be read
            s = flat[at:at + n]
            if (s in KNOWN or s == 'r' and at) and sum(t > 0 for t in tones[at:at + n]) <= 1:
                rest = split(at + n)
                if rest is not None: return [(s, max(tones[at:at + n]) or (0 if s == 'r' else 5))] + rest
        return None
    got = split(0)
    assert got, word
    return got


KNOWN: set[str] = set()  # every syllable there is, filled in from the voice's dictionary


def spoken(tokens, pinyin, shown=True):
    """The words of a sentence with the tones people really say: [[(syllable, tone), …] or a stop, …]."""
    words = []
    for t, p in zip(tokens, pinyin):
        stop = next((STOP[c] for c in t if c in STOP), None)
        words.append(stop if stop else [list(x) for x in syllables(p)] if re.search('[a-zA-Zāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜ]', p) else ',')
    # 不 and 一, by what follows in the same breath.
    run = []
    for t, w in zip(tokens, words):
        if isinstance(w, str): run.append(None); continue
        han = [c for c in t if '\u4e00' <= c <= '\u9fff']
        for k, s in enumerate(w): run.append((han[k] if len(han) == len(w) else '', s, t))
    for k, x in enumerate(run):
        nxt = run[k + 1] if k + 1 < len(run) else None
        if shown or not x or not nxt or x[1][1] == 5: continue
        if x[0] == '不' and x[1][1] in (2, 4): x[1][1] = 2 if nxt[1][1] == 4 else 4
        if x[0] == '一' and x[1][1] == 1 and nxt[0] and nxt[0] not in '月号二三四五六七八九十百零班点' and not (k and run[k - 1] and run[k - 1][0] in '第十百零星期周二三四五六七八九'):
            x[1][1] = 2 if nxt[1][1] in (4,) or nxt[0] == '个' else 4
    # Low tones: inside a word first.
    def lift(group):
        for a, b in zip(group, group[1:]):
            if a[1] == 3 and b[1] == 3: a[1] = 2
    clause = []
    for w in words + ['.']:
        if isinstance(w, list): clause.append(w); continue
        for x in clause: lift([s for s in x if s[1] or s[0] != 'r'])
        # Across words, in pairs from the end: 我很好 is wǒ hén hǎo.
        flat = [s for x in clause for s in x if s[0] != 'r']
        for k in range(len(flat) - 2, -1, -1):
            if flat[k][1] == 3 and flat[k + 1][1] == 3: flat[k][1] = 2
        clause = []
    return words
