const MARK = ['', '\u0304', '\u0301', '\u030c', '\u0300']
const isMark = (c: string) => MARK.indexOf(c) > 0

/** Same word with other tones, for telling near-identical pinyin apart. */
export function toneTwins(p: string, n: number, rnd = Math.random): string[] {
  const s = [...p.normalize('NFD')], at = s.map((c, i) => (isMark(c) ? i : -1)).filter((i) => i >= 0)
  if (!at.length) return []
  const out = new Set<string>()
  for (let tries = 0; tries < 60 && out.size < n; tries++) {
    const t = [...s], flips = at.length > 1 && rnd() < 0.35 ? 2 : 1
    for (let f = 0; f < flips; f++) t[at[Math.floor(rnd() * at.length)]] = MARK[1 + Math.floor(rnd() * 4)]
    const q = t.join('').normalize('NFC')
    if (q !== p.normalize('NFC')) out.add(q)
  }
  return [...out]
}

/** Letters only: tones, spaces, apostrophes and tone numbers don't count. ü may be typed v or u. */
export const plain = (p: string) => p.normalize('NFD').replace(/u\u0308/gi, 'v').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '')
export const samePinyin = (given: string, want: string) => { const a = plain(given), b = plain(want); return a === b || a === b.replace(/v/g, 'u') }
export const markTone = (v: string, t: number) => (v + (MARK[t] ?? '')).normalize('NFC')
