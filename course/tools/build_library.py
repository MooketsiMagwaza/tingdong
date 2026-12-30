"""Seven openly licensed picture stories with volunteer recordings, from the Global African Storybook Project (CC BY).

Expects shallow clones of global-asp and gasp-audio in .notes/scratch/lib; pictures and the English originals come from GitHub.
"""
import json, pathlib, re, shutil, subprocess, urllib.request
from concurrent.futures import ThreadPoolExecutor
ROOT = pathlib.Path(__file__).parent.parent
LIB, OUT = ROOT / '.notes/scratch/lib', ROOT / 'public/library'
RAW = 'https://raw.githubusercontent.com/global-asp'
WANT = {'0007': '0007_looking-for-water', '0008': '0008_what-are-you-doing', '0049': '0049_the-rainbow', '0057': '0057_sane-in-the-market', '0248': '0248_my-trip-to-the-zoo', '0001': '0001_a-very-tall-man', '0064': '0064_joy-goes-to-school'}


def pages(text):
    head, *rest = re.split(r'^##\s*$', text, flags=re.M)
    meta = dict(re.findall(r'^\* (\w+): (.+)$', rest[-1], flags=re.M))
    title = re.search(r'^# (.+)$', head, flags=re.M)[1].strip()
    body = [' '.join(p.split()) for p in rest[:-1]]
    return title, body, meta


def grab(url, to):
    if not to.exists(): to.write_bytes(urllib.request.urlopen(url, timeout=40).read())


books, jobs = [], []
for n, en in WANT.items():
    title, body, meta = pages(next((LIB / 'global-asp/zh').glob(f'{n}*.md')).read_text())
    assert meta['License'] == '[CC-BY]', n
    en_title, en_body, _ = pages(urllib.request.urlopen(f'{RAW}/asp-source/master/en/{en}.md', timeout=40).read().decode())
    d = OUT / n; d.mkdir(parents=True, exist_ok=True)
    clips = sorted((next((LIB / 'gasp-audio/zh').glob(f'{n}*')) / 'mp3').glob('*.mp3'))
    print(n, title, len(body), 'pages', len(en_body), 'English', len(clips), 'clips')
    for c in clips: shutil.copyfile(c, d / c.name)
    for i in range(len(body) + 1): jobs.append((f'{RAW}/asp-imagebank/master/medium/{n}/{i + 1:02}.jpg', d / f'{i + 1:02}.jpg'))
    books.append(dict(id=n, zh=title, en=en_title, pages=[dict(zh=z.replace(' ', ''), en=e, n=i + 2) for i, (z, e) in enumerate(zip(body, en_body))],
                      text=meta['Text'], art=meta['Illustration'], tr=meta['Translation'], clips=len(clips)))
with ThreadPoolExecutor(8) as ex: list(ex.map(lambda j: grab(*j), jobs))
(ROOT / 'src/data/library.json').write_text(json.dumps(books, ensure_ascii=False, separators=(',', ':')))
