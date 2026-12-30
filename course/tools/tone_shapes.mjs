// Measures the shape of every tone from recordings of people, and how often the check in src/tone.ts is right.
// Usage: node tools/tone_shapes.mjs <folder with person_<word>_<tones>.f32, 16 kHz> [--write]
// The words are Yue Tan's from Audio-CMN. Half of them make the shapes and the others test them.
// Chen Wang's syllables are never used for the shapes: they stand for a voice that was not heard before.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { registerHooks } from 'node:module'
registerHooks({ load: (url, ctx, next) => url.endsWith('.json') ? next(url, { ...ctx, importAttributes: { type: 'json' } }) : next(url, ctx) })
const here = new URL('..', import.meta.url).pathname, file = here + 'src/data/tones.json'
if (!fs.existsSync(file)) fs.writeFileSync(file, '{}')
const T = await import('../src/tone.ts'), dir = process.argv[2]
const read = (b) => T.track(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)))
const all = fs.readdirSync(dir).sort().map((f) => { const [, h, t] = f.replace('.f32', '').split('_'); return { h, tones: T.saidTones({ t: [...t].map(Number) }), t: read(fs.readFileSync(`${dir}/${f}`)) } })
const other = fs.readdirSync(here + 'public/syllables').filter((f) => /[1-4]\.mp3$/.test(f)).filter((_, i) => i % 2).map((f) => ({ h: f, tones: [Number(f.at(-5))], t: read(execFileSync('ffmpeg', ['-v', 'error', '-i', `${here}public/syllables/${f}`, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'], { maxBuffer: 1e8 })) }))
const middle = (l) => { let s = 0, n = 0; for (const x of l) for (const p of x.t.pitch) if (!Number.isNaN(p)) { s += p; n++ } return s / n }
const mid = middle(all), mid2 = middle(other), train = all.filter((_, i) => i % 2 === 0), test = all.filter((_, i) => i % 2).slice(0, 330)
const L = { 1: [4, 4], 2: [-3, 3], 3: [-4, -6], 4: [5, -5], 5: [-1, -4] }, med = (l) => { const s = [...l].sort((a, b) => a - b); return s[s.length >> 1] }
let table = {}; for (const t of [1, 2, 3, 4, 5]) for (const p of 'amz') table[`${t}${p}`] = { m: Array.from({ length: T.POINTS }, (_, k) => L[t][0] + ((L[t][1] - L[t][0]) * k) / (T.POINTS - 1)), s: Array(T.POINTS).fill(3) }
for (let round = 0; round < 4; round++) {
  const got = {}
  for (const x of train) { const f = T.fit(x.t, x.tones, { mid, n: 99 }, table, mid); if (!f) continue; let a = T.extent(x.t)[0]; x.tones.forEach((t, i) => { const p = T.points(x.t.pitch, a, f.ends[i]); a = f.ends[i]; if (p) (got[`${t}${T.place(i, x.tones.length)}`] ??= []).push(p.map((q) => q - mid)) }) }
  for (const [k, l] of Object.entries(got)) if (l.length > 9) table[k] = { m: Array.from({ length: T.POINTS }, (_, q) => +med(l.map((p) => p[q])).toFixed(2)), s: Array.from({ length: T.POINTS }, (_, q) => { const m = med(l.map((p) => p[q])); return +Math.max(1.6, med(l.map((p) => Math.abs(p[q] - m))) * 1.483).toFixed(2) }), n: l.length }
}
for (const [k, v] of Object.entries(table)) { console.log(k, v.n ?? 0, v.m.join(' '), '±', v.s.join(' ')); delete v.n }
if (process.argv.includes('--write')) fs.writeFileSync(file, JSON.stringify(table) + '\n')
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const run = (name, list, voice) => {
  const good = [], bad = []; let no = 0
  for (const x of list) {
    const right = T.judge(x.t, x.tones, voice, table, 0); if (!right) { no++; continue }
    for (const r of right) if (r.want !== 5) good.push(r.sure)
    // The same recording held against a word with one other tone: as if a learner had said it wrong.
    const at = x.tones.flatMap((t, i) => (t === 5 ? [] : [i])), i = at[Math.floor(rnd() * at.length)]; if (i === undefined) continue
    const real = x.tones[i], o = [1, 2, 3, 4].filter((t) => t !== real)[Math.floor(rnd() * 3)], w = T.judge(x.t, x.tones.map((t, j) => (j === i ? o : t)), voice, table, 0); if (w) bad.push([w[i].sure, w[i].got === real])
  }
  const pc = (n, d) => `${((n / d) * 100).toFixed(1)}%`
  console.log(`${name}: ${good.length} syllables, ${no} unread`)
  for (const m of [1, 2, 3, 4, 6]) console.log(`  margin ${m}: right accepted ${pc(good.filter((s) => s <= m).length, good.length)}, wrong caught ${pc(bad.filter(([s]) => s > m).length, bad.length)}, and named rightly ${pc(bad.filter(([s, r]) => s > m && r).length, bad.length)}`)
}
run('new words, voice known', test, { mid, n: 9 }); run('new words, first time heard', test, T.NEW_VOICE); run('new words, after somebody else', test, { mid: 5, n: 30 }); run('another voice, known', other, { mid: mid2, n: 9 }); run('another voice, first time heard', other, T.NEW_VOICE)
console.log('middles', mid.toFixed(1), mid2.toFixed(1))
