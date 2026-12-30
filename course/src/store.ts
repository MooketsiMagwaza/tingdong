import { useSyncExternalStore } from 'react'
import { setSpeed } from './audio.ts'
import { allWords, nodes, words, type Word } from './content.ts'
import { learn, type Know, type Skill } from './mind.ts'
import { charList } from './more.ts'
import type { Mix } from './quiz.ts'
import { DAY, newCard, review, strength, type Card, type Grade } from './srs.ts'

/** `did` counts the parts of the daily session finished that day. */
export type Step = 'cards' | 'lesson' | 'chars' | 'ears' | 'quiz'
export type Day = { xp: number; lessons: number; cards: number; right: number; wrong: number; did?: Partial<Record<Step, number>> }
export type Slip = { n: number; left: number; at: number }
export type Score = { at: number; name: string; right: number; total: number }
export type Note = { id: string; at: number; text: string }
export type Clip = { id: string; title: string }
export type Result = { level: 1 | 2; date: number; right: number; total: number }
export type Own = { h: string; p: string; g: string; at: number; line?: string; en?: string }
export type State = {
  onboarded: boolean; goal: number; done: Record<string, number>; skipTo: number
  cards: Record<string, Card>; days: Record<string, Day>; tones: number[][]
  hearts: number; heartAt: number
  remind: { on: boolean; time: string; lastShown: string }
  notes: Record<string, Note[]>; clips: Clip[]; results: Result[]
  pinyin: boolean
  /** The same words from other directions: `r:` recall from English, `l:` by ear. `chars` are handwriting cards. */
  sides: Record<string, Card>; chars: Record<string, Card>; both: boolean
  know: Record<string, Know>; mix: Mix; slips: Record<string, Slip>; fixed: number; scores: Score[]
  lives: boolean; speed: number; write: boolean; heard: string[]
  /** Words and lines saved from videos. The card key is the text itself. */
  own: Record<string, Own>
}

export const MAX_HEARTS = 5
export const HEART_MS = 20 * 60_000
const KEY = 'manman:v1'
const fresh = (): State => ({
  onboarded: false, goal: 40, done: {}, skipTo: 0, cards: {}, days: {},
  tones: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), hearts: MAX_HEARTS, heartAt: 0,
  remind: { on: false, time: '19:00', lastShown: '' }, notes: {}, clips: [], results: [], pinyin: true,
  sides: {}, chars: {}, both: true, know: {}, mix: {}, slips: {}, fixed: 0, scores: [], lives: false, speed: 1, write: true, heard: [], own: {},
})

/** `?sample` shows a made-up learner so the charts can be judged. It never touches saved progress. */
export const sample = typeof location !== 'undefined' && new URLSearchParams(location.search).has('sample')

let state: State = sample ? sampleState() : load()
const subs = new Set<() => void>()
setSpeed(state.speed)

function load(): State {
  try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return fresh() }
}
export const get = () => state
export function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
  if (!sample) try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked: keep going in memory */ }
  setSpeed(state.speed)
  subs.forEach((f) => f())
}
export const useStore = <T,>(pick: (s: State) => T): T => {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, get)
  return pick(s)
}

export function dayKey(t = Date.now()) { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const blank: Day = { xp: 0, lessons: 0, cards: 0, right: 0, wrong: 0 }
export const today = (s: State): Day => s.days[dayKey()] ?? blank
function log(add: Partial<Day>) {
  const k = dayKey()
  const d = { ...(state.days[k] ?? blank) }
  for (const [f, v] of Object.entries(add)) if (f !== 'did') d[f as 'xp'] += v as number
  set({ days: { ...state.days, [k]: d } })
}

export function streak(s: State, now = Date.now()) {
  const noon = new Date(now); noon.setHours(12, 0, 0, 0)
  let t = noon.getTime(), n = 0
  if (!s.days[dayKey(t)]?.xp) t -= DAY
  while (s.days[dayKey(t)]?.xp) { n++; t -= DAY }
  return n
}

/** Index of the furthest node that can be opened. */
export function reached(s: State) {
  let i = s.skipTo
  while (i < nodes.length && s.done[nodes[i].id]) i++
  return Math.min(i, nodes.length - 1)
}

export function hearts(s: State, now = Date.now()) {
  if (s.hearts >= MAX_HEARTS) return MAX_HEARTS
  return Math.min(MAX_HEARTS, s.hearts + Math.floor((now - s.heartAt) / HEART_MS))
}
export function nextHeartMin(s: State, now = Date.now()) {
  return Math.max(1, Math.ceil((HEART_MS - ((now - s.heartAt) % HEART_MS)) / 60_000))
}
export function loseHeart() {
  if (!state.lives) return
  const now = Date.now(), h = hearts(state, now)
  const heartAt = h >= MAX_HEARTS ? now : now - ((now - state.heartAt) % HEART_MS)
  set({ hearts: Math.max(0, h - 1), heartAt })
}
export const gainHeart = () => set({ hearts: Math.min(MAX_HEARTS, hearts(state) + 1), heartAt: Date.now() })

/** Ticks off part of today's session. */
export function mark(step: Step) {
  const k = dayKey(), d = state.days[k] ?? blank
  set({ days: { ...state.days, [k]: { ...d, did: { ...d.did, [step]: (d.did?.[step] ?? 0) + 1 } } } })
}
export type Lesson4Me = { fixed?: string; slipped?: string; from: number; to: number }
/** Everything an answer changes: today's count, the level of the word, what it was mixed up with, and the mistakes list. */
export function answer(ok: boolean, h?: string, skill: Skill = 'meaning', picked?: string) {
  log(ok ? { right: 1 } : { wrong: 1 })
  if (!h || !words[h]) return
  const now = Date.now(), know = { ...state.know, [h]: learn(state, h, skill, ok, now) }, mix = { ...state.mix }, slips = { ...state.slips }
  if (!ok && picked && picked !== h && words[picked]) mix[`${h}>${picked}`] = (mix[`${h}>${picked}`] ?? 0) + 1
  // Telling a pair apart again weakens the link between them.
  if (ok) for (const k of Object.keys(mix)) if (k.startsWith(`${h}>`)) { mix[k] -= 0.5; if (mix[k] <= 0) delete mix[k] }
  let fixed = state.fixed
  if (!ok) slips[h] = { n: (slips[h]?.n ?? 0) + 1, left: 2, at: now }
  else if (slips[h]) { if (slips[h].left <= 1) { delete slips[h]; fixed++ } else slips[h] = { ...slips[h], left: slips[h].left - 1 } }
  set({ know, mix, slips, fixed })
}
export function keepScore(name: string, right: number, total: number) { if (total) set((s) => ({ scores: [...s.scores, { at: Date.now(), name, right, total }].slice(-80) })) }
export function toneAnswer(real: number, given: number) {
  const t = state.tones.map((r) => [...r]); t[real - 1][given - 1]++; set({ tones: t })
}
export function addCards(list: string[]) {
  const cards = { ...state.cards }
  for (const h of list) cards[h] ??= newCard(Date.now())
  set({ cards })
}
export function finish(id: string, list: string[], xp: number) {
  addCards(list)
  set({ done: { ...state.done, [id]: (state.done[id] ?? 0) + 1 } })
  log({ xp, lessons: 1 })
}
/** Card keys: a plain word is Chinese to English, `r:` is English to Chinese, `l:` is by ear. */
export const wordOf = (key: string) => key.replace(/^[rl]:/, '')
export const cardOf = (s: State, key: string): Card | undefined => (key[1] === ':' ? s.sides[key] : s.cards[key])
/** What is on a card: a word of the course, or something saved from a video. */
export const cardWord = (s: State, h: string): Word | undefined => words[h] ?? (s.own[h] && { ...s.own[h], u: 0, l: 1, a: '', t: [], f: 0 })
/** Takes in what was saved while watching. A word the course knows keeps its own card and gains the line it was heard in. */
export function bringIn(list: Own[]) {
  const own = { ...state.own }, cards = { ...state.cards }
  let n = 0
  for (const o of list) { if (own[o.h]) continue; own[o.h] = o; cards[o.h] ??= newCard(Date.now()); n++ }
  if (n) set({ own, cards })
  return n
}
export function dropOwn(h: string) {
  const own = { ...state.own }, cards = { ...state.cards }, sides = { ...state.sides }
  delete own[h]
  if (!words[h]) { delete cards[h]; delete sides[`r:${h}`]; delete sides[`l:${h}`] }
  set({ own, cards, sides })
}
export function gradeCard(key: string, g: Grade) {
  const now = Date.now(), h = wordOf(key), card = review(cardOf(state, key) ?? newCard(now), g, now)
  if (key !== h) set({ sides: { ...state.sides, [key]: card } })
  else {
    // Once a word is recognised, it opens the harder directions a day apart.
    const sides = { ...state.sides }
    if (state.both && card.ivl >= 1) { sides[`r:${h}`] ??= { ...newCard(now), due: now + DAY }; if (words[h] && !words[h].say) sides[`l:${h}`] ??= { ...newCard(now), due: now + 2 * DAY } }
    set({ cards: { ...state.cards, [h]: card }, sides })
  }
  if (g !== 'hard' && words[h]) set({ know: { ...state.know, [h]: learn(state, h, key[0] === 'r' && key !== h ? 'type' : key !== h ? 'listen' : 'meaning', g !== 'again', now, 0.5) } })
  log({ cards: 1, xp: g === 'again' ? 0 : 1 })
}
export function gradeChar(c: string, g: Grade) {
  set({ chars: { ...state.chars, [c]: review(state.chars[c] ?? newCard(Date.now()), g, Date.now()) } })
  log({ cards: 1, xp: g === 'again' ? 0 : 1 })
}
export const addXp = (xp: number) => log({ xp })
export const dueCards = (s: State, now = Date.now()) => Object.keys(s.cards).filter((h) => s.cards[h].due <= now).sort((a, b) => s.cards[a].due - s.cards[b].due)
const byDue = (all: Record<string, Card>, now: number) => Object.keys(all).filter((k) => all[k].due <= now).sort((a, b) => all[a].due - all[b].due)
/** Word cards due in every direction. */
export const dueAll = (s: State, now = Date.now()) => [...dueCards(s, now), ...(s.both ? byDue(s.sides, now) : [])].filter((k) => cardWord(s, wordOf(k)))
export const dueChars = (s: State, now = Date.now()) => byDue(s.chars, now)
/** The words said most often come first, whichever unit they are in. */
export const newWords = (s: State, n: number) => allWords.filter((w) => !s.cards[w.h]).sort((a, b) => b.f - a.f).slice(0, n).map((w) => w.h)
export const newChars = (s: State, n: number) => charList.filter((c) => !s.chars[c.c]).slice(0, n).map((c) => c.c)

/** Today's guided session. Lessons follow the daily goal: 20 points is one, 40 two, 80 four, 160 eight. */
export function plan(s: State) {
  const d = today(s), did = d.did ?? {}, due = dueAll(s).length, lessons = Math.max(1, Math.round(s.goal / 20))
  const odd = Math.floor(Date.now() / DAY) % 3
  return [
    { id: 'cards' as const, done: due === 0 && (d.cards > 0 || Object.keys(s.cards).length === 0), skip: Object.keys(s.cards).length === 0, name: due ? `Review ${due} card${due === 1 ? '' : 's'}` : 'Flashcards reviewed' },
    { id: 'lesson' as const, done: d.lessons >= lessons, skip: false, name: lessons === 1 ? 'One lesson' : `${Math.min(d.lessons, lessons)} of ${lessons} lessons` },
    { id: 'chars' as const, done: (did.chars ?? 0) > 0, skip: false, name: newChars(s, 1).length ? 'Five characters' : 'Write five characters' },
    { id: 'ears' as const, done: (did.ears ?? 0) > 0, skip: false, name: ['Tone training', 'Sounds that trip you up', 'Speak out loud'][odd], odd },
    { id: 'quiz' as const, done: (did.quiz ?? 0) > 0, skip: Object.keys(s.cards).filter((h) => words[h]).length < 4, name: 'Ten questions picked for you' },
  ].filter((x) => !x.skip)
}
export function reset() { state = fresh(); set({}) }
export const exportData = () => JSON.stringify(state, null, 2)

function sampleState(): State {
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const s = fresh()
  s.onboarded = true
  for (let i = 0; i < 118; i++) {
    const rest = i > 11 && rnd() < 0.24
    if (!rest) { const xp = Math.round(12 + rnd() * rnd() * 110); s.days[dayKey(Date.now() - i * DAY)] = { xp, lessons: Math.ceil(xp / 25), cards: Math.round(xp / 3), right: Math.round(xp / 1.4), wrong: Math.round(rnd() * 9) } }
  }
  s.skipTo = 0
  for (const n of nodes.slice(0, 57)) s.done[n.id] = 1
  allWords.filter((w) => w.u <= 9 || (w.u === 10 && rnd() < 0.6)).forEach((w) => {
    const ivl = Math.round(Math.max(0, (11 - w.u) * 3.4 * rnd()))
    s.cards[w.h] = { ivl, due: Date.now() + (ivl - 2) * DAY * rnd(), ease: 2.4, reps: 4, lapses: 0 }
  })
  allWords.filter((w) => s.cards[w.h]).forEach((w) => { const n = 2 + Math.floor(rnd() * 7), v = 2.6 - w.u * 0.16 + rnd() * 2.2 - 0.9; s.know[w.h] = { v, n, ok: Math.round(n * 0.8), run: Math.floor(rnd() * 3), at: Date.now() - rnd() * 6 * DAY } })
  charList.filter((c) => c.u <= 6 && rnd() < 0.86).forEach((c) => { const ivl = Math.round(Math.max(0, (8 - c.u) * 3 * rnd())); s.chars[c.c] = { ivl, due: Date.now() + (ivl - 1.5) * DAY * rnd(), ease: 2.4, reps: 3, lapses: 0 } })
  s.mix = { '买>卖': 3, '卖>买': 2, '里>这': 1, '哪>那': 3, '四>十': 2, '姐姐>妹妹': 2, '晚上>早上': 1, '喝>吃': 1 }
  s.slips = { 买: { n: 3, left: 2, at: Date.now() - DAY }, 哪: { n: 2, left: 1, at: Date.now() - 2 * DAY }, 妹妹: { n: 2, left: 2, at: Date.now() - DAY }, 半: { n: 1, left: 1, at: Date.now() - 3 * DAY } }
  s.fixed = 23
  s.scores = [11, 13, 12, 15, 14, 16, 15, 17, 18].map((right, i) => ({ at: Date.now() - (9 - i) * DAY, name: 'Quiz', right, total: 20 }))
  s.days[dayKey()] = { xp: 26, lessons: 1, cards: 18, right: 21, wrong: 3, did: { chars: 1 } }
  s.tones = [[46, 3, 1, 5], [4, 31, 14, 2], [2, 17, 28, 3], [6, 1, 2, 52]]
  s.results = [{ level: 1, date: Date.now() - 9 * DAY, right: 27, total: 40 }, { level: 1, date: Date.now() - 2 * DAY, right: 33, total: 40 }]
  return s
}
