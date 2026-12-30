import type { Word } from './content.ts'
import shapes from './data/tones.json' with { type: 'json' }

/**
 * Listens for the tones of a word. The pitch is followed through the recording, the word is cut into its syllables
 * where that fits best, and each one is held against the shape every tone has. Nothing leaves the device.
 * The shapes were measured by `tools/tone_shapes.mjs`, which also says how often this is right.
 */
export const RATE = 16000, HOP = 160, POINTS = 6
const WIN = 384, LOW = 65, HIGH = 480, KEEP = 5
/** What a frame costs without a pitch, a step of one semitone in a hundredth of a second, and starting or stopping. */
const NONE = 0.42, STEEP = 0.045, TURN = 0.22
/** Pitch in semitones above 100 Hz for every hundredth of a second, NaN where there is none. */
export type Track = { pitch: Float32Array; loud: Float32Array }
/** Every frame offers a few pitches (YIN), and the smoothest way through all of them is taken. */
export function track(x: Float32Array): Track {
  const short = Math.floor(RATE / HIGH), long = Math.ceil(RATE / LOW), n = Math.max(0, Math.floor((x.length - WIN - long) / HOP) + 1)
  const pitch = new Float32Array(n).fill(NaN), loud = new Float32Array(n), d = new Float32Array(long + 2)
  for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < WIN; j++) e += x[i * HOP + j] ** 2; loud[i] = Math.sqrt(e / WIN) }
  const top = [...loud].sort((a, b) => b - a)[Math.floor(n * 0.05)] ?? 0
  type Way = { p: number; cost: number; from: number }
  const ways: Way[][] = []
  for (let i = 0; i < n; i++) {
    const found: { p: number; c: number }[] = []
    if (loud[i] >= top * 0.06 && loud[i] >= 0.002) {
      const at = i * HOP; let sum = 0; d[0] = 1
      for (let lag = 1; lag <= long; lag++) { let s = 0; for (let j = 0; j < WIN; j += 2) { const q = x[at + j] - x[at + j + lag]; s += q * q } sum += s; d[lag] = sum ? (s * lag) / sum : 1 }
      for (let lag = short; lag < long; lag++) if (d[lag] < 0.6 && d[lag] <= d[lag - 1] && d[lag] < d[lag + 1]) {
        const a = d[lag - 1], b = d[lag], c = d[lag + 1], bend = a - 2 * b + c
        // Twice the length of a wave fits as well as the wave does, so the longer one pays a little.
        found.push({ p: 12 * Math.log2(RATE / (lag + (bend ? (0.5 * (a - c)) / bend : 0)) / 100), c: b + 0.05 * Math.log2(lag / short) })
      }
      found.sort((a, b) => a.c - b.c)
    }
    const last = ways[i - 1], here: Way[] = [{ p: NaN, c: NONE }, ...found.slice(0, KEEP)].map(({ p, c }) => {
      if (!last) return { p, cost: c, from: -1 }
      let cost = Infinity, from = 0
      last.forEach((w, k) => { const v = Number.isNaN(p), u = Number.isNaN(w.p), t = w.cost + (v && u ? 0 : v || u ? TURN : Math.abs(p - w.p) * STEEP); if (t < cost) { cost = t; from = k } })
      return { p, cost: cost + c, from }
    })
    ways.push(here)
  }
  if (n) for (let i = n - 1, k = ways[i].reduce((a, w, j) => (w.cost < ways[i][a].cost ? j : a), 0); i >= 0; i--) { pitch[i] = ways[i][k].p; k = ways[i][k].from }
  // A voice that lasts a few hundredths of a second is a click.
  for (let i = 0; i < n; i++) if (!Number.isNaN(pitch[i])) { let j = i; while (j < n && !Number.isNaN(pitch[j])) j++; if (j - i < 4) pitch.fill(NaN, i, j); i = j }
  return { pitch, loud }
}

/** The tones as they are said: a third before a third rises. A break between the two halves of a long word is not known here, so runs of three stay as written. */
export function saidTones(w: Pick<Word, 't'>): number[] { return w.t.map((t, i) => (t === 3 && w.t[i + 1] === 3 ? 2 : t)) }

export type Shape = { m: number[]; s: number[] }
export type Shapes = Record<string, Shape>
export type Voice = { mid: number; n: number }
export const place = (i: number, n: number) => (n === 1 ? 'a' : i === n - 1 ? 'z' : 'm')
/** Pitch at even steps through a stretch, or nothing when too little of it was voiced. */
export function points(p: Float32Array, a: number, b: number): number[] | null {
  const at: number[] = []; for (let i = a; i < b; i++) if (!Number.isNaN(p[i])) at.push(i)
  if (at.length < 5) return null
  const first = at[0], last = at[at.length - 1], out: number[] = []
  for (let k = 0, j = 0; k < POINTS; k++) { const x = first + ((last - first) * k) / (POINTS - 1); while (j < at.length - 2 && at[j + 1] < x) j++; const l = at[j], r = at[Math.min(j + 1, at.length - 1)], f = r > l ? Math.min(1, Math.max(0, (x - l) / (r - l))) : 0; out.push(p[l] * (1 - f) + p[r] * f) }
  return out
}
/** Where the word begins and ends: from the first pitch to the last sound, as a low tone often ends in a creak that has no pitch. */
export function extent(t: Track): [number, number] { const top = Math.max(0, ...t.loud) * CREAK; let a = 0, b = t.pitch.length; while (a < b && Number.isNaN(t.pitch[a])) a++; while (b > a && Number.isNaN(t.pitch[b - 1]) && t.loud[b - 1] < top) b--; return [a, b] }
const STEP = 2, CREAK = 0.2
/** What it costs to say nothing about a syllable without enough pitch. Low and falling tones lose it most. */
const MUTE = [0, 7, 7, 4, 5, 5]
type Cut = { score: number; ends: number[]; mid: number }
/** The best way to cut the word for these tones, and how well it fits. */
export function fit(t: Track, tones: number[], voice: Voice, table: Shapes = shapes as Shapes, hold?: number): Cut | null {
  const [a, b] = extent(t), n = tones.length, F = Math.floor((b - a) / STEP)
  if (F < n * 3) return null
  const seg = new Map<number, number[] | null>(), get = (i: number, j: number) => { const k = i * 1000 + j; if (!seg.has(k)) seg.set(k, points(t.pitch, a + i * STEP, a + j * STEP)); return seg.get(k)! }
  const peak = Math.max(...t.loud.slice(a, b)), quiet = (j: number) => { const i = a + j * STEP; return Number.isNaN(t.pitch[i]) ? 0 : t.loud[i] / peak }
  // An unknown voice may sit anywhere; a known one hardly moves.
  const slack = Math.max(1.2, 5 / Math.sqrt(1 + voice.n)), least = Math.max(3, Math.floor(F / n / 3))
  let top: Cut | null = null
  for (const mid of hold !== undefined ? [hold] : [-3, -2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25, 3].map((q) => voice.mid + q * slack * 0.7)) {
    let row: (Cut | null)[] = Array(F + 1).fill(null); row[0] = { score: -((mid - voice.mid) ** 2) / (2 * slack * slack), ends: [], mid }
    for (let k = 0; k < n; k++) {
      const next: (Cut | null)[] = Array(F + 1).fill(null), sh = table[`${tones[k]}${place(k, n)}`]
      for (let i = 0; i <= F; i++) { const from = row[i]; if (!from) continue
        for (let j = k === n - 1 ? F : i + least; j <= F - (n - 1 - k) * least; j++) {
          const p = get(i, j)
          let s = from.score - (p ? 0 : MUTE[tones[k]]); for (let q = 0; q < POINTS; q++) s -= !p ? Math.log(sh.s[q]) : (p[q] - mid - sh.m[q]) ** 2 / (2 * sh.s[q] ** 2) + Math.log(sh.s[q])
          s -= ((j - i) / F * n - 1) ** 2 * 3; if (k < n - 1) s -= quiet(j) * 2
          if (!next[j] || s > next[j]!.score) next[j] = { score: s, ends: [...from.ends, a + j * STEP], mid }
        } }
      row = next
    }
    const end = row[F]; if (end && (!top || end.score > top.score)) top = end
  }
  return top
}
export type Heard = { want: number; got: number; ok: boolean; sure: number }
/** How much better another tone has to fit before it is called a mistake. Learners lose heart at false alarms. */
export const MARGIN = 4
/** What each syllable sounded like. Null when there was too little voice to tell. */
export function judge(t: Track, tones: number[], voice: Voice, table: Shapes = shapes as Shapes, margin = MARGIN): Heard[] | null {
  const m = middle(t); if (voice.n && m !== null && Math.abs(m - voice.mid) > 4.5) voice = { mid: m, n: 1 } // somebody else is speaking
  const base = fit(t, tones, voice, table); if (!base) return null
  return tones.map((want, i) => {
    if (want === 5) return { want, got: 5, ok: true, sure: 0 }
    let got = want, lead = 0
    const here = points(t.pitch, i ? base.ends[i - 1] : extent(t)[0], base.ends[i]); if (!here) return { want, got, ok: true, sure: 0 }
    const off = (tone: number) => { const sh = table[`${tone}${place(i, tones.length)}`]; return here.reduce((a, v, q) => a + (v - base.mid - sh.m[q]) ** 2 / (2 * sh.s[q] ** 2) + Math.log(sh.s[q]), 0) }
    for (const alt of [1, 2, 3, 4]) { if (alt === want) continue; const f = fit(t, tones.map((x, j) => (j === i ? alt : x)), voice, table); if (f && f.score - base.score > lead) { lead = f.score - base.score; got = alt } }
    // How it looks where the word was cut for the right tone counts as well, or another tone could win by cutting elsewhere.
    lead = Math.max(0, lead * 0.75 + Math.max(0, Math.min(lead, off(want) - off(got))) * 0.25)
    return { want, got: lead > margin ? got : want, ok: lead <= margin, sure: lead }
  })
}
const middle = (t: Track) => { const p = [...t.pitch].filter((q) => !Number.isNaN(q)); return p.length < 12 ? null : p.reduce((a, b) => a + b, 0) / p.length }
/** The middle of a voice settles as more is heard of it. */
export function learnVoice(v: Voice, t: Track): Voice { const m = middle(t), n = Math.min(v.n, 15); return m === null ? v : { mid: (v.mid * n + m) / (n + 1), n: v.n + 1 } }
export const NEW_VOICE: Voice = { mid: 7, n: 0 }
/** What to do about it, in a few words. */
export const ADVICE: Record<number, string> = { 1: 'Start high and stay there, like holding a note.', 2: 'Let it climb, like asking “what?”', 3: 'Drop low and stay low.', 4: 'Start high and let it fall fast, like a firm “no!”' }
