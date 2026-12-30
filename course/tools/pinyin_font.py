"""Patrick Hand has no ǖ ǘ ǚ ǜ. This puts them together from its own ü and its own tone marks, in a small font of their own.
Usage: uv run --with fonttools --with brotli python tools/pinyin_font.py
"""
import pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).parent.parent
fonts = [TTFont(ROOT / f'node_modules/@fontsource/patrick-hand/files/patrick-hand-{part}-400-normal.woff2') for part in ('latin', 'latin-ext')]


def contours(ch):
    font = next(f for f in fonts if ord(ch) in f.getBestCmap())
    glyphs, name = font.getGlyphSet(), font.getBestCmap()[ord(ch)]
    pen = DecomposingRecordingPen(glyphs); glyphs[name].draw(pen)
    out = []
    for op in pen.value:
        if op[0] == 'moveTo': out.append([])
        out[-1].append(op)
    return out, glyphs[name].width


def bounds(shape):
    pen = BoundsPen(None)
    for op, args in shape: getattr(pen, op)(*args)
    return pen.bounds


def draw(shapes, dy=0, dx=0):
    for shape in shapes:
        for op, args in shape: yield op, tuple((x + dx, y + dy) for x, y in args)


base, width = contours('ü')
body = max(bounds(s)[3] - bounds(s)[1] for s in base)
dots = [s for s in base if bounds(s)[3] - bounds(s)[1] < body / 2]
top, middle = max(bounds(s)[3] for s in dots), sum(bounds(s)[0] + bounds(s)[2] for s in dots) / 2 / len(dots)
glyphs, widths, cmap = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': (width, 0)}, {}
for ch, like in zip('ǖǘǚǜ', 'ūúǔù'):
    # The mark is whatever stands above the u.
    mark = max(contours(like)[0], key=lambda s: bounds(s)[1]); x0, y0, x1, _ = bounds(mark)
    pen = TTGlyphPen(None)
    for op, args in [*draw(base), *draw([mark], round(top + 45 - y0), round(middle - (x0 + x1) / 2))]: getattr(pen, op)(*args)
    name = f'uni{ord(ch):04X}'; glyphs[name] = pen.glyph(); widths[name] = (width, 0); cmap[ord(ch)] = name
b = FontBuilder(fonts[0]['head'].unitsPerEm, isTTF=True)
b.setupGlyphOrder(list(glyphs)); b.setupCharacterMap(cmap); b.setupGlyf(glyphs); b.setupHorizontalMetrics(widths)
b.setupHorizontalHeader(ascent=fonts[0]['hhea'].ascent, descent=fonts[0]['hhea'].descent)
b.setupNameTable({'familyName': 'Tingdong Pinyin', 'styleName': 'Regular', 'copyright': 'Made from Patrick Hand, Copyright (c) 2012 Patrick Wagesreiter', 'licenseDescription': 'SIL Open Font License 1.1'})
b.setupOS2(sTypoAscender=fonts[0]['hhea'].ascent, sTypoDescender=fonts[0]['hhea'].descent); b.setupPost()
b.font.flavor = 'woff2'; b.save(ROOT / 'public/fonts/pinyin.woff2')
