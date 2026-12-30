import { allWords, cut, PARTS, units, words, type PathNode, type Sentence, type Word } from './content.ts'
import type { Skill } from './mind.ts'
import { grammar, type Grammar } from './more.ts'
import { toneTwins } from './pinyin.ts'

export type Exercise =
  | { kind: 'meet'; word: Word }
  | { kind: 'point'; point: Grammar }
  | { kind: 'say'; sentence: Sentence }
  | { kind: 'choose'; ask: 'meaning' | 'hanzi' | 'listen'; word: Word; options: Word[] }
  | { kind: 'tone'; word: Word; at: number }
  | { kind: 'match'; words: Word[] }
  | { kind: 'build'; sentence: Sentence; bank: string[]; on?: string }
  | { kind: 'gap'; sentence: Sentence; at: number; options: string[] }
  | { kind: 'hear' | 'read'; sentence: Sentence; options: string[]; on?: string }
  | { kind: 'pinyin'; word: Word; options: string[] }
  | { kind: 'type'; word: Word }
  | { kind: 'dictate'; sentence: Sentence; bank: string[]; on?: string }

/** The word a question is about and the skill it tests, so the answer can be learned from. */
export function about(e: Exercise): { h?: string; skill: Skill } {
  if (e.kind === 'choose') return { h: e.word.h, skill: e.ask }
  if (e.kind === 'tone' || e.kind === 'pinyin' || e.kind === 'type') return { h: e.word.h, skill: e.kind }
  if (e.kind === 'gap') return { h: e.sentence.t[e.at], skill: 'gap' }
  if (e.kind === 'meet') return { h: e.word.h, skill: 'meaning' }
  if (e.kind === 'point') return { skill: 'read' }
  if (e.kind === 'say') return { skill: 'build' }
  if (e.kind === 'match') return { skill: 'meaning' }
  return { h: e.on, skill: e.kind }
}

/** The same question with its answers in new places, so the word is remembered and not the position. */
export function reshuffled(e: Exercise): Exercise {
  if (e.kind === 'choose') return { ...e, options: shuffle(e.options) }
  if ('options' in e) return { ...e, options: shuffle(e.options) }
  if ('bank' in e) return { ...e, bank: shuffle(e.bank) }
  return { ...e }
}

const isPunct = (t: string) => /^[，。？！、]$/.test(t)
export const spoken = (s: Sentence) => s.t.filter((t) => !isPunct(t))

export function shuffle<T>(list: T[], rnd = Math.random): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const senses = (w: Word) => w.g.toLowerCase().replace(/\(.*?\)/g, '').split(/[;,]/).map((s) => s.trim()).filter(Boolean)
const SMALL = new Set(['to', 'the', 'a', 'an', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'be', 'is', 'it', 'one', 'word', 'measure', 'by', 'go', 'come', 'with', 'very'])
const content = (w: Word) => w.g.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((x) => x && !SMALL.has(x)).map((x) => x.replace(/(?<=..)s$/, ''))
/** 前 (front; before) and 前面 (in front): a shared character and a shared English word means both could be marked right. */
const kin = (a: Word, b: Word) => [...a.h].some((c) => b.h.includes(c)) && content(a).some((x) => content(b).includes(x))
/** True when two words would both be a fair answer, so they must not share a question. */
export function clash(a: Word, b: Word, near = true) {
  return a.h === b.h || (near && kin(a, b)) || a.p === b.p || senses(a).some((s) => senses(b).includes(s))
}

/** Wrong answers for a word. `first` are the ones to try before anything else, such as words mixed up before. */
export function distractors(word: Word, n: number, rnd = Math.random, first: Word[] = []): Word[] {
  const near = allWords.filter((w) => w.u <= word.u && w.u >= word.u - 2)
  const pool = [...first, ...shuffle(near, rnd), ...shuffle(allWords.filter((w) => w.u <= Math.max(word.u, 3)), rnd)]
  const out: Word[] = []
  for (const w of pool) {
    if (out.length === n) break
    if (!clash(w, word) && !out.some((o) => clash(o, w))) out.push(w)
  }
  return out
}

export const choose = (word: Word, ask: 'meaning' | 'hanzi' | 'listen', rnd: () => number, first: Word[] = []): Exercise =>
  ({ kind: 'choose', ask, word, options: shuffle([word, ...distractors(word, 3, rnd, first)], rnd) })

export const canPinyin = (w: Word) => w.t.some((t) => t !== 5)
export const pinyin = (word: Word, rnd: () => number): Exercise => ({ kind: 'pinyin', word, options: shuffle([word.p, ...toneTwins(word.p, 3, rnd)], rnd) })

export const canTone = (w: Word) => w.t.some((t) => t !== 5) && !w.say

/** A third tone before another third tone is said as a second. Asking for "the" tone there would mark a good ear wrong. */
export const shifts = (w: Word, i: number) => w.t[i] === 3 && w.t[i + 1] === 3
export const toneSpots = (w: Word) => w.t.map((t, i) => (t === 5 || shifts(w, i) ? -1 : i)).filter((i) => i >= 0)
export function tone(word: Word, rnd: () => number): Exercise {
  const spots = toneSpots(word)
  return { kind: 'tone', word, at: spots[Math.floor(rnd() * spots.length)] }
}

export function build(sentence: Sentence, upTo: number, rnd: () => number): Exercise {
  const need = spoken(sentence)
  const extra = shuffle(allWords.filter((w) => w.u <= upTo && w.h.length < 4 && !need.includes(w.h)), rnd).slice(0, need.length > 5 ? 2 : 3)
  return { kind: 'build', sentence, bank: shuffle([...need, ...extra.map((w) => w.h)], rnd) }
}

export function gap(sentence: Sentence, focus: Set<string>, rnd: () => number): Exercise | null {
  const at = sentence.t.findIndex((t) => focus.has(t) && t in words && !['很', '了', '也', '不'].includes(t))
  if (at < 0) return null
  const w = words[sentence.t[at]]
  // Offer only words from a different meaning area, picked far enough away that they can't also fit.
  const options = distractors(w, 8, rnd).filter((d) => !sentence.t.includes(d.h) && d.g.includes('to ') !== w.g.includes('to ')).slice(0, 2)
  if (options.length < 2) return null
  return { kind: 'gap', sentence, at, options: shuffle([w.h, ...options.map((o) => o.h)], rnd) }
}

export function hear(sentence: Sentence, rnd: () => number): Exercise {
  const others = shuffle(units.flatMap((u) => u.sentences).filter((s) => s.en !== sentence.en), rnd).slice(0, 2)
  return { kind: 'hear', sentence, options: shuffle([sentence.en, ...others.map((o) => o.en)], rnd) }
}

/** Sentences the learner can read at this point in the unit, newest vocabulary first. */
export function readable(node: PathNode): Sentence[] {
  const unit = units[node.unit - 1]
  const known = new Set(node.kind === 'lesson' ? unit.words.slice(0, cut(unit, node.part + 1)) : unit.words)
  const later = new Set(unit.words.filter((w) => !known.has(w)))
  const fresh = new Set(node.words)
  return unit.sentences.filter((s) => !s.t.some((t) => later.has(t))).sort((a, b) =>
    Number(b.t.some((t) => fresh.has(t))) - Number(a.t.some((t) => fresh.has(t))))
}

/** The patterns of a unit, spread over its lessons. */
export const pointsOf = (node: PathNode) => (node.kind === 'lesson' ? grammar.filter((g) => g.u === node.unit).filter((_, i, all) => (all.length < PARTS ? i + PARTS - all.length : i % PARTS) === node.part) : [])

export function makeLesson(node: PathNode, rnd: () => number = Math.random): Exercise[] {
  const list = node.words.map((h) => words[h])
  const lines = readable(node)
  if (node.kind === 'check') {
    const pick = shuffle(list, rnd)
    const s = shuffle(lines, rnd)
    return [
      ...pick.slice(0, 3).map((w) => choose(w, 'meaning', rnd)),
      ...s.slice(0, 1).map((x) => hear(x, rnd)),
      ...pick.slice(3, 6).map((w) => choose(w, 'listen', rnd)),
      ...s.slice(1, 3).map((x) => build(x, node.unit, rnd)),
      { kind: 'match', words: distinct(pick.slice(6)) },
      ...pick.slice(11, 13).map((w) => choose(w, 'hanzi', rnd)),
      ...pick.filter(canTone).slice(0, 2).map((w) => tone(w, rnd)),
      ...s.slice(3, 5).map((x) => build(x, node.unit, rnd)),
    ]
  }
  const out: Exercise[] = []
  const asks = ['meaning', 'listen', 'hanzi'] as const
  list.forEach((w, i) => {
    out.push({ kind: 'meet', word: w })
    if (i > 0) out.push(choose(list[i - 1], asks[i % 3], rnd))
    if (i % 2 === 1 && canTone(w)) out.push(tone(w, rnd))
  })
  if (list.length) out.push(choose(list[list.length - 1], 'meaning', rnd))
  const met = new Set([...units.slice(0, node.unit - 1).flatMap((u) => u.words), ...units[node.unit - 1].words.slice(0, cut(units[node.unit - 1], node.part + 1))])
  for (const point of pointsOf(node)) {
    out.push({ kind: 'point', point })
    // Built straight after, from the examples that use only words met so far.
    for (const s of point.eg.filter((e) => e.t.every((t) => !words[t] || met.has(t))).slice(0, 2)) out.push(build(s, node.unit, rnd))
  }
  const focus = new Set(node.words)
  if (lines[0]) out.push(build(lines[0], node.unit, rnd))
  if (list.length >= 4) out.push({ kind: 'match', words: distinct(list) })
  const g = lines.map((s) => gap(s, focus, rnd)).find(Boolean)
  if (g) out.push(g)
  if (lines[1]) out.push(hear(lines[1], rnd))
  if (lines[2]) out.push(build(lines[2], node.unit, rnd))
  // A second look after everything else has been in the way, in another form each time.
  const later = ['listen', 'hanzi', 'meaning'] as const
  shuffle(list, rnd).forEach((w, i) => out.push(i % 3 === 2 && !w.say ? { kind: 'type', word: w } : choose(w, later[i % 3], rnd)))
  const aloud = lines[0] ?? pointsOf(node)[0]?.eg[0]
  if (aloud) out.push({ kind: 'say', sentence: aloud })
  return out
}

/** Up to five words with no shared meanings, so every pair in a match round is unique. */
export function distinct(list: Word[]): Word[] {
  const out: Word[] = []
  for (const w of list) if (out.length < 5 && !out.some((o) => clash(o, w))) out.push(w)
  // A unit of near-twins (前, 前面, 后, 后面) still gets a match, as long as no two glosses are the same.
  if (out.length < 3) for (const w of list) if (out.length < 4 && !out.some((o) => o.h === w.h || clash(o, w, false))) out.push(w)
  return out
}

/** A 12-question test over everything before `unit`, used to jump ahead. */
export function makeSkipTest(unit: number, rnd: () => number = Math.random): Exercise[] {
  const pool = shuffle(allWords.filter((w) => w.u < unit && w.u >= unit - 8), rnd)
  const s = shuffle(units.filter((u) => u.n < unit && u.n >= unit - 4).flatMap((u) => u.sentences), rnd)
  return [...pool.slice(0, 8).map((w, i) => choose(w, (['meaning', 'listen', 'hanzi'] as const)[i % 3], rnd)), ...s.slice(0, 4).map((x) => build(x, unit - 1, rnd))]
}

const TIME = new Set(['今天', '明天', '昨天', '现在', '早上', '上午', '中午', '下午', '晚上', '今年', '明年', '去年', '每天'])
const WHO = new Set(['我', '你', '他', '她', '我们', '他们', '爸爸', '妈妈'])
/** Chinese lets a time word swap places with the subject, so accept both orders. */
export function sentenceOk(sentence: Sentence, given: string[]): boolean {
  const want = spoken(sentence)
  if (want.join('') === given.join('')) return true
  const [a, b, ...rest] = want
  if ((TIME.has(a) && WHO.has(b)) || (WHO.has(a) && TIME.has(b))) return [b, a, ...rest].join('') === given.join('')
  return false
}
