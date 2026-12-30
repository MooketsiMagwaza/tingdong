"""Turns tools/content/*.txt into src/data/content.json, spoken audio and subset Chinese fonts.

Run with `npm run content`. Audio that already exists is kept, so re-runs are quick.
"""
import hashlib, json, pathlib, re, shutil, subprocess, sys, unicodedata
from pypinyin import pinyin, Style

ROOT = pathlib.Path(__file__).parent.parent
SRC = ROOT / 'tools/content'
AUDIO = ROOT / 'public/audio'
WHO = ('f', 'm', 'en', 'lin', 'mei', 'an', 'bo', 'tao', 'kai')
# One character, several readings: say a short phrase so the right one is heard.
SAY = {'得': '跑得快', '地': '慢慢地', '着': '坐着', '了': '好了', '过': '去过', '们': '我们', '的': '我的', '吧': '走吧', '呢': '你呢', '吗': '好吗', '啊': '好啊'}
EXTRA = {'小月': 'Xiǎoyuè', '北京': 'Běijīng', '上海': 'Shànghǎi', '每天': 'měitiān', '没': 'méi', '王': 'Wáng', '难': 'nán', '慢慢': 'mànmàn', '看看': 'kànkan', '美国': 'Měiguó',
         '吃饭': 'chīfàn', '一下': 'yíxià', '看书': 'kànshū', '回家': 'huíjiā', '下雪': 'xiàxuě', '贵姓': 'guìxìng', '不用': 'búyòng', '又': 'yòu', '这种': 'zhèzhǒng',
         '错过': 'cuòguò', '过生日': 'guò shēngrì', '些': 'xiē', '点儿': 'diǎnr', '十分': 'shífēn',
         '小林': 'Xiǎolín', '小波': 'Xiǎobō', '小美': 'Xiǎoměi', '小涛': 'Xiǎotāo'}
MARKS = {'\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4}
SPLIT = re.compile(r' (?=[^a-z ])')  # a part starts with its glyph; its gloss may hold spaces

names: dict[str, tuple[str, str]] = {}  # every clip: its text and who says it, for tools/record.py


def speak(text, voice='f', rate='-10%'):
    key = hashlib.sha1(f'{voice}|{rate}|{text}'.encode()).hexdigest()[:10]
    assert voice in WHO, voice
    names[key] = (text, voice)
    return key


def syllable_tones(py, n):
    """Read the tone marks out of a pinyin string, returning n numbers (5 = neutral)."""
    s = unicodedata.normalize('NFD', py.replace("'", ' '))
    marks = [MARKS[c] for c in s if c in MARKS]
    if len(marks) == n:
        return marks
    return None


NUMBER = set('一二三四五六七八九十百千两几零第')


def as_said(t, p):
    """不 and 一 change their tone before the next syllable. The pinyin over a sentence shows what is said."""
    out = list(p)
    for i, x in enumerate(t):
        if x not in ('不', '一') or i + 1 >= len(t): continue
        nxt = next((MARKS[c] for c in unicodedata.normalize('NFD', p[i + 1]) if c in MARKS), 0)
        if x == '不':
            if nxt == 4: out[i] = 'bú'
        elif i and t[i - 1][-1] in NUMBER | set('周') or t[i + 1][0] in (NUMBER | set('月号')) - set('百千万'): continue  # counting: level
        elif nxt == 4 or t[i + 1] == '个': out[i] = 'yí'
        elif nxt: out[i] = 'yì'
    return out

# Recordings that say something else than the course teaches.
NOT_BY_PEOPLE = {'喂'}  # said wèi, as when calling out to somebody


def main():
    units, words, gloss = [], {}, {}
    for ln in (SRC / 'units.txt').read_text().splitlines():
        if ln.startswith('#'):
            n, title, zh, blurb, tip = [x.strip() for x in ln[1:].split('|')]
            units.append(dict(n=int(n), title=title, zh=zh, blurb=blurb, tip=tip, level=1 if int(n) <= 15 else 2, words=[], sentences=[]))
        elif ln.startswith('>'):
            zh, en = [x.strip() for x in ln[1:].split('=')]
            units[-1]['sentences'].append(dict(t=zh.split(), en=en))
        elif ln.strip():
            h, p, g = ln.split('|')
            w = dict(h=h, p=p, g=g, u=units[-1]['n'], l=units[-1]['level'], a=speak(SAY.get(h, h)))
            if h in SAY:
                w['say'] = SAY[h]
            chars = [c for c in h if c != '儿' or h in ('儿子', '女儿')]
            t = syllable_tones(p, len(chars))
            if t is None:  # has neutral syllables: take pypinyin's reading for this word
                t = [int(x[0][-1]) if x[0][-1].isdigit() else 5 for x in pinyin(''.join(chars), style=Style.TONE3)]
                ours = [MARKS[c] for c in unicodedata.normalize('NFD', p) if c in MARKS]
                if [x for x in t if x != 5] != ours:
                    if len(chars) == 1: t = [5] if not ours else ours
                    elif len(ours) == len(chars) - 1: t = ours + [5]
                    else: print('check tones', h, p, t)
            w['t'] = t
            words[h] = w
            units[-1]['words'].append(h)
    for u in units:
        for s in u['sentences']:
            plain = ''.join(s['t'])
            s['p'] = as_said(s['t'], [words[t]['p'] if t in words else EXTRA.get(t, t) for t in s['t']])
            unknown = [t for t in s['t'] if t not in words and t not in EXTRA and not re.match(r'[，。？！、]', t)]
            if unknown: print('no pinyin for', unknown)
            s['a'] = speak(plain, 'f' if len(plain) % 2 else 'm', '-15%')
            s['e'] = speak(re.sub(r' *\(.*?\)', '', s['en']), 'en', '+0%')
    # How often each word is said in film and television, in millionths of everything said.
    said = {w: int(n) for w, n in (ln.split() for ln in (SRC / 'heard.txt').read_text().splitlines() if ln[0] != '#')}
    for w in words.values(): w['f'] = said.get(w['h'], 0)
    # A word of one syllable is said by a person, wherever there is a recording: nothing else is as clear about the tone.
    for w in words.values():
        if len(w['h']) > 1 or w['h'] in SAY: continue
        plain = ''.join(x for x in unicodedata.normalize('NFD', w['p'].replace('ü', 'v').replace('ǚ', 'v\u030c').replace('ǜ', 'v\u0300')) if x not in MARKS)
        if (ROOT / f"public/syllables/{plain}{w['t'][0]}.mp3").exists():
            old = w['a']; w['a'] = f"syllables/{plain}{w['t'][0]}"; names.pop(old, None)
    # Longer words are said by a person too: Audio-CMN by Yue Tan, CC BY-SA 4.0. The build of these clips only runs where there is a clone of it.
    # The words it lacks are from Wikimedia Commons where somebody said them, put there by hand. THIRD_PARTY.md names the speakers.
    src, dst = ROOT / '.notes/scratch/cmn/repo/64k/hsk', ROOT / 'public/people'
    for w in words.values():
        said_as = SAY.get(w['h'], w['h'])
        if w['a'].startswith('syllables/'): continue
        f = dst / (hashlib.sha1(said_as.encode()).hexdigest()[:10] + '.mp3')
        if not f.exists() and said_as not in NOT_BY_PEOPLE and (src / f"cmn-{said_as}.mp3").exists():
            dst.mkdir(exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src / f"cmn-{said_as}.mp3"), '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,loudnorm=I=-18:TP=-2', '-ar', '24000', '-ac', '1', '-b:a', '48k', '-map_metadata', '-1', str(f)], check=True)
        if f.exists(): old = w['a']; w['a'] = f'people/{f.stem}'; not any(x['a'] == old for x in words.values()) and names.pop(old, None)  # 们 is heard in 我们
    stories = read_stories(words)
    exams = []
    for lv in (1, 2):
        head, *rows = (SRC / f'exam{lv}.txt').read_text().splitlines()
        _, mins, passmark = [x.strip() for x in head[1:].split('|')]
        ex = dict(level=lv, minutes=int(mins) if lv == 1 else 60, pass_=int(passmark), sections=[])
        for r in rows:
            k, *f = r.split('|')
            if k == 'S': ex['sections'].append(dict(title=f[0], how=f[1], qs=[])); continue
            q = dict(q=f[1], o=f[2].split(';')) if k != 'W' else dict(q=f[1], o=[f[2]])
            if k == 'L':
                q['lines'] = []
                for line in f[0].split('/'):
                    who, text = line.split(':', 1)
                    q['lines'].append(dict(who=who, zh=text, a=speak(text, 'f' if who == '女' else 'm', '-12%')))
            elif k == 'W': q['text'], q['write'] = f[0], True
            else: q['text'] = f[0]
            ex['sections'][-1]['qs'].append(q)
        exams.append(ex)
    out = dict(units=units, words=words, exams=exams, stories=stories)
    more = read_more(words)
    talk = read_scenes(words)
    (ROOT / 'src/data/scenes.json').write_text(json.dumps(talk, ensure_ascii=False, separators=(',', ':')))
    culture = read_culture()
    library = json.loads((ROOT / 'src/data/library.json').read_text()) if (ROOT / 'src/data/library.json').exists() else []
    (ROOT / 'src/data').mkdir(exist_ok=True)
    (ROOT / 'src/data/content.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    (ROOT / 'src/data/more.json').write_text(json.dumps(more, ensure_ascii=False, separators=(',', ':')))
    # One word a day, for the card on the path and for the phone's home screen. Words that mean nothing on their own are left out.
    light = set('的 了 吗 呢 吧 啊 得 地 着 过 们 个 件 本 条 位 次 块 元 岁 号 第 完 喂 往 从 离 被 把 就 才 再 只 都 也 还 和 跟'.split())
    def line(h):
        own = [s for u in units for s in u['sentences'] if h in s['t']] + [s for s in more['real'] if h in s['t']]
        return ''.join(min(own, key=lambda s: abs(len(''.join(s['t'])) - 7))['t']) if own else ''
    daily = [[h, w['p'], w['g'].split(';')[0].strip(), line(h)] for h, w in words.items() if h not in light and 'measure word' not in w['g'].split(';')[0]]
    daily.sort(key=lambda w: hashlib.sha1(w[0].encode()).hexdigest())
    (ROOT / 'public/daily.json').write_text(json.dumps(daily, ensure_ascii=False, separators=(',', ':')))
    (ROOT / 'src/data/culture.json').write_text(json.dumps(culture, ensure_ascii=False, separators=(',', ':')))
    print({k: len(v) for k, v in more.items()}, 'culture', sum(len(g['items']) for g in culture))
    print(len(units), 'units', len(words), 'words', sum(len(u['sentences']) for u in units), 'sentences', len(names), 'clips')

    chars = set(json.dumps([out, more, library, culture, talk], ensure_ascii=False)) | set((ROOT / 'tools/content/extra-chars.txt').read_text())
    for p in (ROOT / 'src').rglob('*.[ts][sv][xg]*'): chars |= set(p.read_text())
    for p in (ROOT / 'src').rglob('*.ts'): chars |= set(p.read_text())
    txt = ROOT / '.notes/scratch/chars.txt'; txt.parent.mkdir(parents=True, exist_ok=True)
    txt.write_text(''.join(sorted(c for c in chars if ord(c) > 0x2e00)))
    for src, num, name in (('/usr/share/fonts/noto-cjk/NotoSerifCJK-Bold.ttc', 2, 'serif-sc-bold'), ('/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc', 2, 'sans-sc')):
        subprocess.run([sys.executable, '-m', 'fontTools.subset', src, f'--font-number={num}', f'--text-file={txt}', '--flavor=woff2', f'--output-file={ROOT}/public/fonts/{name}.woff2'], check=True)
    (ROOT / '.notes/scratch/clips.json').write_text(json.dumps(names, ensure_ascii=False))
    spare()


def tokens(zh, words, where):
    """Split a spaced sentence into words with their pinyin."""
    t = zh.split()
    unknown = [x for x in t if x not in words and x not in EXTRA and not re.match(r'[，。？！、]', x)]
    if unknown: print('no pinyin for', unknown, 'in', where)
    return dict(t=t, p=as_said(t, [words[x]['p'] if x in words else EXTRA.get(x, x) for x in t]))


def rows(name):
    return [ln for ln in (SRC / name).read_text().splitlines() if ln.strip()]


MEANS = {'老': '耂', '士': '十', '比': '匕'}  # parts that only happen to sound alike


def bare(p):
    return ''.join(x for x in unicodedata.normalize('NFD', p.replace('ü', 'v')) if x not in MARKS)


def parts_first(chars):
    """The order of the units, except that a character comes after the ones it is built from."""
    out = {}
    def put(c, seen=()):
        if c in out or c in seen: return
        for q, _ in chars[c]['parts']:
            if q in chars and q != c: put(q, (*seen, c))
        out[c] = chars[c]
    for c in sorted(chars, key=lambda c: chars[c]['u']): put(c)
    return out


def read_more(words):
    """Characters, building blocks, grammar, drills, phrases, sounds and real sentences."""
    chars, first = {}, {}
    for w in words.values():
        for c in w['h']: first.setdefault(c, w['u'])
    for ln in rows('chars.txt'):
        c, p, g, parts, hook = ln.split('|')
        t = [MARKS[x] for x in unicodedata.normalize('NFD', p) if x in MARKS]
        plain = ''.join(x for x in unicodedata.normalize('NFD', p.replace('ü', 'v').replace('ǜ', 'v\u0300').replace('ǚ', 'v\u030c')) if x not in MARKS)
        chars[c] = dict(c=c, p=p, g=g, u=first[c], hook=hook, s=plain + str(t[0] if t else 5),
                        parts=[(re.match(r'[^a-z]+', x)[0], re.sub(r'^[^a-z]+', '', x)) for x in SPLIT.split(parts)])
        # A part said almost like the whole character is there for its sound.
        said = {q: 'zǐ' if q == '子' else pinyin(q, style=Style.TONE)[0][0] for q, _ in chars[c]['parts'] if len(q) == 1 and '\u4e00' <= q <= '\u9fff' and q != c and q not in MEANS.get(c, '')}
        near = [q for q, v in said.items() if bare(v) == bare(p)]
        if near: chars[c]['by'] = [near[0], said[near[0]]]
    chars = parts_first(chars)
    blocks = []
    for ln in rows('parts.txt'):
        if ln.startswith('#'): blocks.append(dict(title=ln[1:].strip(), items=[])); continue
        c, g, tip = ln.split('|')
        blocks[-1]['items'].append(dict(c=c, g=g, tip=tip, eg=[k for k, v in chars.items() if k != c and any(q[0] == c for q in v['parts'])][:12]))
    grammar = []
    for ln in rows('grammar.txt'):
        if ln.startswith('#'):
            u, title, name, tip = [x.strip() for x in ln[1:].split('|')]
            grammar.append(dict(u=int(u), title=title, name=name, tip=tip, eg=[])); continue
        # @ the pattern, ? why it is so, x what beginners say | what it should be | because
        if ln[0] in '@?x' and ln[1] == ' ':
            if ln[0] == 'x': wrong, right, note = [x.strip() for x in ln[2:].split('|')]; grammar[-1]['slip'] = dict(wrong=wrong, right=right, note=note)
            else: grammar[-1]['form' if ln[0] == '@' else 'why'] = ln[2:].strip()
            continue
        zh, en = [x.strip() for x in ln.split('=')]
        plain = zh.replace(' ', '')
        grammar[-1]['eg'].append(dict(tokens(zh, words, 'grammar'), en=en, a=speak(plain, 'f' if len(plain) % 2 else 'm', '-15%')))
    drills = []
    for ln in rows('drills.txt'):
        if ln.startswith('#'):
            _, title, zh = [x.strip() for x in ln[1:].split('|')]
            drills.append(dict(u=1, title=title, zh=zh, lines=[])); continue
        zh, en = [x.strip() for x in ln.split('=')]
        plain = zh.replace(' ', '')
        s = dict(tokens(zh, words, 'drills'), en=en, a=speak(plain, 'f' if len(plain) % 2 else 'm', '-15%'))
        drills[-1]['lines'].append(s)
        drills[-1]['u'] = max([drills[-1]['u']] + [words[x]['u'] for x in s['t'] if x in words])
    phrases = []
    for ln in rows('phrases.txt'):
        if ln.startswith('#'):
            title, zh, note = [x.strip() for x in ln[1:].split('|')]
            phrases.append(dict(title=title, zh=zh, note=note, items=[])); continue
        h, p, en = ln.split('|')
        phrases[-1]['items'].append(dict(h=h, p=p, en=en, a=speak(h, 'f' if len(h) % 2 else 'm', '-12%')))
    real = []
    for ln in rows('tatoeba.txt'):
        if ln.startswith('#'): continue
        u, zh, en, i, by, ei, eby = ln.split('|')
        plain = zh.replace(' ', '')
        real.append(dict(tokens(zh, words, 'tatoeba'), u=int(u), en=en, id=int(i), by=by, eid=int(ei), eby=eby, a=speak(plain, 'f' if len(plain) % 2 else 'm', '-10%')))
    sounds = dict(sets=[], pairs=[], steps=[])
    for ln in rows('sounds.txt'):
        if ln.startswith('T '): sounds['sets'] = ln.split()[1:]
        elif ln.startswith('S '): sounds['steps'].append(dict(zip(('name', 'tip'), [x.strip() for x in ln[2:].split('|')]), items=[]))
        elif ln.startswith('- '): sounds['steps'][-1]['items'].append([x.strip() for x in ln[2:].split('|')])
        elif ln.startswith('P '):
            name, tip, pairs = [x.strip() for x in ln[2:].split('|')]
            sounds['pairs'].append(dict(name=name, tip=tip, pairs=[x.split(':') for x in pairs.split()]))
    # Human recordings of single syllables: Audio-CMN by Chen Wang, CC BY-SA 4.0.
    src, dst = ROOT / '.notes/scratch/cmn/repo/64k/syllabs', ROOT / 'public/syllables'
    want = {v['s'] for v in chars.values()} | {s + str(t) for s in sounds['sets'] for t in range(1, 5)} | {i[1] for q in sounds['steps'] for i in q['items']} | {x for q in sounds['pairs'] for pr in q['pairs'] for x in pr}
    if src.exists():
        dst.mkdir(exist_ok=True)
        for s in sorted(want):
            if (src / f'cmn-{s}.mp3').exists(): shutil.copyfile(src / f'cmn-{s}.mp3', dst / f'{s}.mp3')
    have = {f.stem for f in dst.glob('*.mp3')}
    print('syllables', len(have), 'without a recording', sorted(want - have))
    for v in chars.values():
        if v['s'] not in have: v.pop('s')
    return dict(chars=chars, blocks=blocks, grammar=grammar, drills=drills, phrases=phrases, real=real, sounds=sounds)


def read_culture():
    """Festivals, food, places and stories. Only those whose picture has been painted."""
    groups = []
    for ln in rows('culture.txt'):
        if ln.startswith('#'):
            en, zh = [x.strip() for x in ln[1:].split('|')]
            groups.append(dict(en=en, zh=zh, items=[])); continue
        k, zh, p, en, note = ln.split('|')
        pic = ROOT / f'public/culture/{k}.webp'
        if pic.exists(): groups[-1]['items'].append(dict(k=k, zh=zh, p=p, en=en, note=note, a=speak(zh, 'f' if len(zh) % 2 else 'm', '-15%')))
    return [g for g in groups if g['items']]


def read_stories(words):
    stories = []
    for ln in (SRC / 'stories.txt').read_text().splitlines():
        if ln.startswith('#'):
            i, unit, zh, en = [x.strip() for x in ln[1:].split('|')]
            stories.append(dict(id=i, unit=int(unit), zh=zh, en=en, lines=[]))
        elif ln.startswith('?'):
            q, o = [x.strip() for x in ln[1:].split('|')]
            stories[-1]['lines'].append(dict(q=q, o=o.split(';')))
        elif ln.strip():
            who, rest = ln.split(':', 1)
            zh, en = [x.strip() for x in rest.split('=')]
            t = zh.split()
            early = [x for x in t if x not in EXTRA and not re.match(r'[，。？！…、]', x) and words.get(x, dict(u=99))['u'] > stories[-1]['unit']]
            if early: print('story', stories[-1]['id'], 'uses early:', early)
            stories[-1]['lines'].append(dict(who=who, t=t, p=as_said(t, [words[x]['p'] if x in words else EXTRA.get(x, x) for x in t]), en=en, a=speak(''.join(t), who, '-12%')))
    return stories


def read_scenes(words):
    """Places to talk, and what the three animals say when they are tapped."""
    scenes, pals = [], {}
    def line(x, voice, unit, **more):
        zh, en = [y.strip() for y in x.split('=', 1)]
        t = zh.split()
        early = [y for y in t if y not in EXTRA and not re.match(r'[，。？！]', y) and words.get(y, dict(u=99))['u'] > unit]
        if early: print('scene uses early:', early, zh)
        return dict(t=t, p=as_said(t, [words[y]['p'] if y in words else EXTRA.get(y, y) for y in t]), en=en, **(dict(a=speak(''.join(t), voice, '-12%')) if voice else {}), **more)
    pal = None
    for ln in rows('scenes.txt'):
        if ln.startswith('# ') and ln.count('|') == 5:
            i, unit, en, zh, who, you = [x.strip() for x in ln[1:].split('|')]
            scenes.append(dict(id=i, unit=int(unit), en=en, zh=zh, who=who, turns=[]))
        elif ln.startswith('#'): continue
        elif ln.startswith('! '): pal, voice = ln[2:].split(); pals[pal] = []
        elif pal: pals[pal].append(line(ln, voice, 25))
        elif ln[0] == '+': scenes[-1]['turns'][-1]['good'].append(line(ln[1:], you, scenes[-1]['unit']))
        elif ln[0] == '~': x, why = ln[1:].split('|'); scenes[-1]['turns'][-1]['poor'].append(line(x, None, scenes[-1]['unit'], why=why.strip()))
        else: scenes[-1]['turns'].append(dict(line(ln.split(':', 1)[1], who, scenes[-1]['unit']), good=[], poor=[]))
    return dict(scenes=scenes, pals=pals)


def spare():
    """Clips that nothing asks for any more go, and what is still to be recorded is counted."""
    AUDIO.mkdir(parents=True, exist_ok=True)
    for f in AUDIO.glob('*.mp3'):
        if f.stem not in names: f.unlink()
    print(len([k for k in names if not (AUDIO / f'{k}.mp3').exists()]), 'clips to record with tools/lines.py and tools/record.py')


main()
