import { allWords, units, words, type Sentence, type Word } from './content.ts'
import { build, canPinyin, canTone, choose, gap, hear, pinyin, shuffle, spoken, tone, type Exercise } from './lesson.ts'
import { chance, HARD, recall, wayOf, type Mind, type Skill } from './mind.ts'
import { examples, real } from './more.ts'
import { plain } from './pinyin.ts'

/** Which wrong answer was picked for which word, as "right>picked". */
export type Mix = Record<string, number>
export const mixedWith = (mix: Mix, h: string) => [...new Set(Object.entries(mix).filter(([k]) => k.split('>').includes(h)).sort((a, b) => b[1] - a[1]).map(([k]) => k.split('>').find((x) => x !== h)!))].filter((x) => words[x])

/** Words that are easy to confuse: the ones you did mix up, then shared characters, then the same sound with other tones. */
export function lookalikes(w: Word, mix: Mix): Word[] {
  const mine = mixedWith(mix, w.h).map((h) => words[h])
  const near = allWords.filter((x) => x.h !== w.h && ([...x.h].some((c) => w.h.includes(c)) || plain(x.p) === plain(w.p)))
  return [...new Set([...mine, ...near])]
}

const others = (s: Sentence, rnd: () => number, n: number) => {
  const pool = [...units.flatMap((u) => u.sentences), ...real]
  // Close cousins first: sentences sharing words make the choice worth thinking about.
  const near = shuffle(pool.filter((o) => o.en !== s.en && o.t.some((t) => t.length > 1 && s.t.includes(t))), rnd)
  const out: string[] = []
  for (const o of [...near, ...shuffle(pool, rnd)]) { if (out.length === n) break; if (o.en !== s.en && !out.includes(o.en) && o.t.join('') !== s.t.join('')) out.push(o.en) }
  return out
}

export type Ask = { skills: Skill[]; mix: Mix; rnd?: () => number; upTo?: number; /** Words the learner has met. Sentences then hold nothing else. */ met?: (h: string) => boolean }
/** Builds one question of a given kind about a word, or null when the word doesn't suit it. */
export function question(h: string, skill: Skill, a: Ask, hard: boolean): Exercise | null {
  const w = words[h], rnd = a.rnd ?? Math.random, upTo = Math.max(a.upTo ?? 0, w.u)
  const lines = () => { const l = examples(h).filter((s) => spoken(s).length >= 2 && s.t.every((t) => !words[t] || t === h || (a.met ? a.met(t) : words[t].u <= upTo + 1))); return shuffle(l, rnd).sort((x, y) => (hard ? y.t.length - x.t.length : x.t.length - y.t.length)).slice(0, 4) }
  const line = () => { const l = lines(); return l.length ? l[Math.floor(rnd() * l.length)] : null }
  const first = hard ? shuffle(lookalikes(w, a.mix).slice(0, 5), rnd) : lookalikes(w, a.mix).filter((x) => a.mix[`${h}>${x.h}`]).slice(0, 1)
  switch (skill) {
    case 'meaning': case 'hanzi': case 'listen': return choose(w, skill, rnd, first)
    case 'pinyin': { if (!canPinyin(w)) return null; const q = pinyin(w, rnd); return q.kind === 'pinyin' && q.options.length === 4 ? q : null }
    case 'tone': return canTone(w) ? tone(w, rnd) : null
    case 'type': return { kind: 'type', word: w }
    case 'gap': { for (const s of lines()) { const g = gap(s, new Set([h]), rnd); if (g) return g } return null }
    case 'hear': { const s = line(); if (!s) return null; const q = hear(s, rnd); return q.kind === 'hear' ? { ...q, options: shuffle([s.en, ...others(s, rnd, 2)], rnd), on: h } : null }
    case 'read': { const s = line(); return s && { kind: 'read', sentence: s, options: shuffle([s.en, ...others(s, rnd, 3)], rnd), on: h } }
    case 'build': case 'dictate': {
      // Only the course's own sentences are used for building from English: real ones often allow more than one word order.
      const pool = lines().filter((s) => spoken(s).length <= 9 && (skill === 'dictate' || !('id' in s))), s = pool[Math.floor(rnd() * pool.length)]
      if (!s) return null
      const b = build(s, upTo, rnd)
      return b.kind === 'build' ? { ...b, kind: skill, on: h } : null
    }
  }
}

export type Past = { h: string; ok: boolean; at: number }
/** Aim for questions you get right about three times in four: hard enough to teach, easy enough to keep going. */
export const AIM = 0.76

/**
 * Picks the next question. Missed words come back a few questions later, easier first. Everything else is drawn towards
 * the words you're most likely to have lost, and asked in the way that lands nearest the target chance.
 */
export function nextQuestion(pool: string[], past: Past[], m: Mind, a: Ask, now: number, push = 0): Exercise | null {
  const rnd = a.rnd ?? Math.random, i = past.length, last = new Map(past.map((p) => [p.h, p]))
  const back = [...last.values()].find((p) => !p.ok && i - p.at >= 3)
  const recent = new Set(past.slice(-Math.min(5, Math.max(1, pool.length - 1))).map((p) => p.h))
  const open = pool.filter((h) => !recent.has(h) && !last.get(h)?.ok)
  const from = open.length ? open : pool.filter((h) => !recent.has(h))
  const mixed = new Set(Object.entries(a.mix).filter(([, n]) => n > 0).flatMap(([k]) => k.split('>')))
  const weigh = (h: string) => (1.05 - recall(m, h, now)) ** 1.5 * (mixed.has(h) ? 1.6 : 1)
  const draw = () => { const list = from.length ? from : pool; let r = rnd() * list.reduce((x, h) => x + weigh(h), 0); for (const h of list) { r -= weigh(h); if (r <= 0) return h } return list[list.length - 1] }
  for (let tries = 0; tries < 30; tries++) {
    const h = back && tries < 8 ? back.h : draw()
    if (!h) return null
    const k = m.know[h], hard = (k?.run ?? 0) >= 2 || push > 0
    const aim = back?.h === h ? 0.88 : Math.max(0.4, AIM - Math.min(4, k?.run ?? 0) * 0.09 - push * 0.12)
    // Best fit is likeliest, near fits get a turn, so a quiz never settles into one kind of question.
    const off = (x: Skill) => Math.abs(chance(m, h, x, now) - aim) + 0.05 * Math.max(0, HARD[x])
    // Getting a word right a few times running is the moment to ask for it from nothing, more often than not.
    const make = a.skills.filter((x) => wayOf(x) === 'make'), from2 = make.length && (k?.run ?? 0) >= 2 && back?.h !== h && rnd() < 0.6 ? make : a.skills
    const order = from2.map((x) => ({ x, r: Math.exp(-off(x) / 0.075) })).map(({ x, r }) => ({ x, r: Math.pow(rnd(), 1 / Math.max(r, 1e-6)) })).sort((x, y) => y.r - x.r).map(({ x }) => x)
    const q = question(h, order[Math.min(order.length - 1, Math.floor(tries / 4))], a, hard)
    if (q) return q
  }
  return choose(words[pool[Math.floor(rnd() * pool.length)]], 'meaning', rnd)
}

export const MIXED: Skill[] = ['meaning', 'listen', 'hanzi', 'pinyin', 'tone', 'gap', 'read', 'hear', 'build', 'dictate', 'type']
export const TYPES: { id: string; name: string; skills: Skill[] }[] = [
  { id: 'mixed', name: 'Everything', skills: MIXED },
  { id: 'choice', name: 'Multiple choice', skills: ['meaning', 'hanzi', 'listen', 'pinyin', 'read', 'gap'] },
  { id: 'listen', name: 'Listening', skills: ['listen', 'hear', 'dictate', 'tone'] },
  { id: 'hanzi', name: 'Characters', skills: ['meaning', 'hanzi', 'pinyin'] },
  { id: 'tones', name: 'Tones and pinyin', skills: ['tone', 'pinyin'] },
  { id: 'lines', name: 'Sentences', skills: ['read', 'hear', 'gap', 'build', 'dictate'] },
  { id: 'type', name: 'Typing', skills: ['type'] },
]
