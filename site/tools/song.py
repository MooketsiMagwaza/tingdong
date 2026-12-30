"""Cuts Noto Serif SC down to the characters on the built site. Run after a build, then build again:
uv run --with fonttools --with brotli python tools/song.py"""
import pathlib, re, subprocess, sys, tempfile
site = pathlib.Path(__file__).resolve().parent.parent
text = ''.join(p.read_text() for d in ('dist', 'src') for e in ('html', 'js', 'ts', 'astro') for p in (site / d).rglob(f'*.{e}'))
want = ''.join(sorted(set(re.findall(r'[\u2e80-\u2fdf\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]', text)))) + ''.join(map(chr, range(32, 127)))
with tempfile.NamedTemporaryFile('w', suffix='.txt') as f:
    f.write(want)
    f.flush()
    subprocess.run([sys.executable, '-m', 'fontTools.subset', '/usr/share/fonts/noto-cjk/NotoSerifCJK-Bold.ttc', '--font-number=2', f'--text-file={f.name}', '--flavor=woff2', f"--output-file={site / 'src/fonts/song.woff2'}"], check=True)
print(len(want), 'characters')
