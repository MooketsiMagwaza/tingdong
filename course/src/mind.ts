/**
 * What the app thinks you know.
 *
 * Every word has a level on the same scale as the questions, so the gap between them gives the chance you'd be right.
 * A right answer to a hard question lifts a word more than one to an easy question, and time pulls every word down.
 */
import { words, type Word } from './content.ts'
import { memory, type Card } from './srs.ts'

export type Skill = 'meaning' | 'listen' | 'hanzi' | 'pinyin' | 'tone' | 'gap' | 'read' | 'hear' | 'build' | 'dictate' | 'type'
/** Three things that grow apart: understanding a word you see, catching it by ear, and saying or writing it yourself. */
export type Way = 'see' | 'hear' | 'make'
/** `v` is the level overall, `w` the three it is made of. */
export type Know = { v: number; n: number; ok: number; run: number; at: number; w?: Record<Way, number> }
export type Mind = { know: Record<string, Know>; cards: Record<string, Card> }

/** How hard each kind of question is, and how often a blind guess gets it right. */
export const HARD: Record<Skill, number> = { meaning: -0.9, read: -0.6, listen: -0.3, hanzi: 0, hear: 0.1, tone: 0.2, pinyin: 0.3, gap: 0.4, build: 0.8, dictate: 1.1, type: 1.4 }
const GUESS: Record<Skill, number> = { meaning: 0.25, read: 0.25, listen: 0.25, hanzi: 0.25, hear: 0.33, tone: 0.25, pinyin: 0.25, gap: 0.33, build: 0.02, dictate: 0.02, type: 0 }
export const SKILL: Record<Skill, string> = { meaning: 'Meaning', read: 'Reading', listen: 'Listening', hanzi: 'Characters', hear: 'Sentences by ear', tone: 'Tones', pinyin: 'Pinyin', gap: 'Fill the gap', build: 'Building sentences', dictate: 'Dictation', type: 'Typing' }

const WAY: Record<Skill, Way> = { meaning: 'see', read: 'see', hanzi: 'see', pinyin: 'see', gap: 'see', listen: 'hear', hear: 'hear', tone: 'hear', build: 'make', dictate: 'make', type: 'make' }
export const wayOf = (s: Skill) => WAY[s]
const sig = (x: number) => 1 / (1 + Math.exp(-x))
const start = (w: Word) => (w.l === 1 ? -1.6 : -1.9)

/** The word's level now, after forgetting: overall, or in one of the three ways. */
export function level(m: Mind, h: string, now: number, way?: Way): number {
  const w = words[h], k = m.know[h], c = m.cards[h]
  if (!w) return -2
  if (!k) return c ? start(w) + 0.7 + Math.min(2.6, Math.log2(1 + c.ivl) * 0.8) * memory(c, now) : start(w)
  const days = Math.max(0, (now - k.at) / 86_400_000)
  const hold = Math.max(1, c?.s ?? c?.ivl ?? 0, k.run)
  return (way ? k.w?.[way] ?? k.v : k.v) - 0.75 * Math.log1p(days / hold)
}

/** Chance of getting this kind of question right today, guesses included. */
export const chance = (m: Mind, h: string, skill: Skill, now: number) => GUESS[skill] + (1 - GUESS[skill]) * sig(level(m, h, now, WAY[skill]) - HARD[skill])
/** Chance of recalling the word today without any choices to help. */
export const recall = (m: Mind, h: string, now: number) => sig(level(m, h, now) - 0.2)

export function learn(m: Mind, h: string, skill: Skill, ok: boolean, now: number, weight = 1): Know {
  const k = m.know[h] ?? { v: 0, n: 0, ok: 0, run: 0, at: now }
  const way = WAY[skill], p = chance(m, h, skill, now), g = GUESS[skill], s = (p - g) / (1 - g)
  const step = Math.max(0.7, 4 / (1 + k.n * 0.25)) * weight
  // The slope of the likelihood, so luck and slips balance out over time.
  // A right answer that could have been a guess says less than one made from nothing.
  const move = step * (ok ? ((1 - g) * s * (1 - s)) / p : -s)
  // What is practised moves fully. The other two follow a little: knowing a word by sight isn't yet saying it.
  const fit = (x: number) => Math.max(-3.5, Math.min(5, x))
  const w = Object.fromEntries((['see', 'hear', 'make'] as const).map((x) => [x, fit(level(m, h, now, x) + move * (x === way ? 1 : way === 'make' ? 0.6 : 0.4))])) as Record<Way, number>
  return { v: (w.see + w.hear + w.make) / 3, w, n: k.n + 1, ok: k.ok + (ok ? 1 : 0), run: ok ? k.run + 1 : 0, at: now }
}

/** Expected mark on a mixed test over a list of words. */
export function forecast(m: Mind, list: string[], now: number) {
  const kinds: Skill[] = ['meaning', 'listen', 'hear', 'gap']
  return list.reduce((a, h) => a + kinds.reduce((b, k) => b + chance(m, h, k, now), 0) / kinds.length, 0) / Math.max(1, list.length)
}
