import { useSyncExternalStore } from 'react'
import { setSpeed } from './audio.ts'
import { allWords, nodes, stories, units, words, type Sentence, type Word } from './content.ts'
import { HARD, learn, type Know, type Skill } from './mind.ts'
import { charList, sounds } from './more.ts'
import type { Mix } from './quiz.ts'
import { learnVoice, NEW_VOICE, type Heard, type Track, type Voice } from './tone.ts'
import { DAY, newCard, review, startOfDay, strength, type Card, type Grade } from './srs.ts'

/** `did` counts the parts of the daily session finished that day. */
export type Step = 'cards' | 'lesson' | 'chars' | 'ears' | 'speak' | 'story' | 'quiz'
export type Day = { xp: number; lessons: number; cards: number; right: number; wrong: number; did?: Partial<Record<Step, number>>; /** As the day began: words met and cards due, so the plan doesn't change under the learner. */ had?: number; owed?: number }
/** `hard` is how hard the question was that was missed. An easier one doesn't clear it. */
export type Slip = { n: number; left: number; at: number; hard?: number }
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
  pinyin: boolean; /** Pinyin goes from words that have been read right a few times. */ fade: boolean; /** Seconds to answer aloud, 0 for no clock. */ secs: number
  /** The same words from other directions: `r:` recall from English, `l:` by ear. `chars` are handwriting cards. */
  sides: Record<string, Card>; chars: Record<string, Card>; both: boolean
  know: Record<string, Know>; mix: Mix; slips: Record<string, Slip>; fixed: number; scores: Score[]
  lives: boolean; speed: number; write: boolean; heard: string[]
  /** Words and lines saved from videos. The card key is the text itself. */
  own: Record<string, Own>
  flow: FlowSet; /** The middle of the learner's voice, for telling tones. */ voice: Voice; /** Tones said aloud: `spoken[wanted - 1][heard - 1]`. */ spoken: number[][]
}
/** How the endless cards run. */
export type FlowSet = { src: 'mix' | 'new' | 'weak' | '1' | '2' | 'all'; mins: number; front: 'zh' | 'en' | 'ear'; sound: boolean; roll: boolean; left: boolean }

export const MAX_HEARTS = 5
export const HEART_MS = 20 * 60_000
const KEY = 'manman:v1'
const fresh = (): State => ({
  onboarded: false, goal: 40, done: {}, skipTo: 0, cards: {}, days: {},
  tones: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), hearts: MAX_HEARTS, heartAt: 0,
  remind: { on: false, time: '19:00', lastShown: '' }, notes: {}, clips: [], results: [], pinyin: true, fade: true, secs: 6,
  sides: {}, chars: {}, both: true, know: {}, mix: {}, slips: {}, fixed: 0, scores: [], lives: false, speed: 1, write: true, heard: [], own: {},
  flow: { src: 'mix', mins: 0, front: 'zh', sound: true, roll: false, left: false }, voice: NEW_VOICE, spoken: [0, 1, 2, 3].map(() => [0, 0, 0, 0]),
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
/** Notes how the day began, before the first thing in it changes that. */
function dawn() {
  const k = dayKey(), d = state.days[k]
  if (d?.had !== undefined) return
  state = { ...state, days: { ...state.days, [k]: { ...(d ?? blank), had: Object.keys(state.cards).length, owed: dueAll(state).length } } }
}
function log(add: Partial<Day>) {
  dawn()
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
  dawn()
  const k = dayKey(), d = state.days[k] ?? blank
  set({ days: { ...state.days, [k]: { ...d, did: { ...d.did, [step]: (d.did?.[step] ?? 0) + 1 } } } })
}
export type Lesson4Me = { fixed?: string; slipped?: string; from: number; to: number }
/** Everything an answer changes: today's count, the level of the word, what it was mixed up with, and the mistakes list. */
export function answer(ok: boolean, h?: string, skill: Skill = 'meaning', picked?: string, weight = 1) {
  log(ok ? { right: 1 } : { wrong: 1 })
  if (!h || !words[h]) return
  const now = Date.now(), know = { ...state.know, [h]: learn(state, h, skill, ok, now, weight) }, mix = { ...state.mix }, slips = { ...state.slips }
  if (!ok && picked && picked !== h && words[picked]) mix[`${h}>${picked}`] = (mix[`${h}>${picked}`] ?? 0) + 1
  // Telling a pair apart again weakens the link between them.
  if (ok) for (const k of Object.keys(mix)) if (k.startsWith(`${h}>`)) { mix[k] -= 0.5; if (mix[k] <= 0) delete mix[k] }
  // A word missed anywhere comes back among the cards tomorrow at the latest.
  const cards = { ...state.cards }, soon = startOfDay(now) + DAY
  if (!ok && cards[h]?.due > soon) cards[h] = { ...cards[h], due: soon }
  let fixed = state.fixed
  if (!ok) slips[h] = { n: (slips[h]?.n ?? 0) + 1, left: 2, at: now, hard: Math.max(HARD[skill], slips[h]?.hard ?? -9) }
  else if (slips[h] && HARD[skill] >= (slips[h].hard ?? -9) - 0.35) { if (slips[h].left <= 1) { delete slips[h]; fixed++ } else slips[h] = { ...slips[h], left: slips[h].left - 1 } }
  set({ know, mix, slips, fixed, cards })
}
export function keepScore(name: string, right: number, total: number) { if (total) set((s) => ({ scores: [...s.scores, { at: Date.now(), name, right, total }].slice(-80) })) }
export function toneAnswer(real: number, given: number) {
  const t = state.tones.map((r) => [...r]); t[real - 1][given - 1]++; set({ tones: t })
}
/** Tones the learner said aloud, and what they sounded like. */
export function heardTones(m: Heard[], t: Track) {
  const spoken = state.spoken.map((r) => [...r]); for (const x of m) if (x.want < 5 && x.got < 5) spoken[x.want - 1][x.got - 1]++
  set({ spoken, voice: learnVoice(state.voice, t) })
}
export function addCards(list: string[]) {
  dawn()
  const cards = { ...state.cards }
  for (const h of list) cards[h] ??= newCard(Date.now())
  set({ cards })
}
/** Words known already: their first reviews are spread over two weeks, so they don't all arrive at once. */
export function addKnown(list: string[]) {
  dawn()
  const cards = { ...state.cards }, now = Date.now()
  list.filter((h) => !cards[h]).forEach((h, i) => { const ivl = 1 + (i % 14); cards[h] = { ...newCard(now), ivl: 14, s: 14, last: now - (14 - ivl) * DAY, due: startOfDay(now) + ivl * DAY, reps: 1 } })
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
  // The same word from another side on the next day would be too easy, so the other cards move at least a third of the way out.
  const apart = (o?: Card) => (o && card.ivl >= 3 && g !== 'again' ? { ...o, due: Math.max(o.due, startOfDay(now) + Math.ceil(card.ivl * 0.3) * DAY) } : o)
  if (key !== h) {
    const sides = { ...state.sides, [key]: card }, twin = key[0] === 'r' ? `l:${h}` : `r:${h}`, cards = { ...state.cards }
    if (sides[twin]) sides[twin] = apart(sides[twin])!
    if (cards[h]) cards[h] = apart(cards[h])!
    set({ sides, cards })
  } else {
    // Once a word is recognised, it opens the harder directions a day apart.
    const sides = { ...state.sides }
    if (state.both && card.ivl >= 1) { sides[`r:${h}`] ??= { ...newCard(now), due: startOfDay(now) + DAY }; if (words[h] && !words[h].say) sides[`l:${h}`] ??= { ...newCard(now), due: startOfDay(now) + 2 * DAY } }
    for (const k of [`r:${h}`, `l:${h}`]) if (state.sides[k]) sides[k] = apart(sides[k])!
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
/** The words people say most come first. Somebody who is just beginning gets them in the order of the lessons: 你 and 好 before 的. */
export const newWords = (s: State, n: number) => allWords.filter((w) => !s.cards[w.h]).sort((a, b) => (Object.keys(s.cards).length < 40 ? a.u - b.u : b.f - a.f)).slice(0, n).map((w) => w.h)
export const newChars = (s: State, n: number) => charList.filter((c) => !s.chars[c.c]).slice(0, n).map((c) => c.c)

/** Lines made only of words already met, for saying aloud. */
export function sayable(s: State): Sentence[] {
  return units.flatMap((u) => u.sentences).filter((x) => x.t.length > 2 && x.t.every((t) => !words[t] || s.cards[t]))
}
/** Above this many cards due, reviews come before anything new. */
export const FULL = 60
export const CARDS_AT_ONCE = 30, CHARS_AT_ONCE = 15
/** Whether tones were ever explained. Nothing asks about them before that. */
export const knowsTones = (s: State) => s.heard.includes('first-tones') || Object.keys(s.cards).length >= 20
export type Todo = { id: Step; name: string; note?: string; done: boolean; min: number; mode?: string }

/** Today's guided session. Lessons follow the daily goal: 20 points is one, 40 two, 80 four. What was due when the day began decides what is in it. */
export function plan(s: State): Todo[] {
  const d = today(s), did = d.did ?? {}, due = dueAll(s).length, owed = d.owed ?? due, had = d.had ?? Object.keys(s.cards).length
  const lessons = Math.max(1, Math.round(s.goal / 20)), full = owed > FULL, day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / DAY)
  const dueC = dueChars(s).length, freshC = dueC > 30 ? 0 : Math.min(5, newChars(s, 5).length), now = Math.min(owed, CARDS_AT_ONCE)
  const list: (Todo | false)[] = [
    !knowsTones(s) && { id: 'ears', done: false, name: 'The four tones', note: 'Before your first words', mode: 'first', min: 4 },
    had > 0 && { id: 'cards', done: due === 0 || (did.cards ?? 0) > 0, name: now ? `Review ${now} card${now === 1 ? '' : 's'}` : 'Flashcards reviewed', note: owed > now ? `${owed} are due. The rest can wait` : undefined, min: Math.ceil((now * 8) / 60) },
    full ? false : { id: 'lesson', done: d.lessons >= lessons, name: lessons === 1 ? 'One lesson' : `${Math.min(d.lessons, lessons)} of ${lessons} lessons`, min: lessons * 6 },
    { id: 'chars', done: (did.chars ?? 0) > 0, name: dueC ? `Write ${Math.min(dueC, CHARS_AT_ONCE)} again` : freshC ? 'Five characters' : 'Write five characters', note: dueC && freshC ? 'Then five new ones, if you like' : undefined, min: 5 },
    knowsTones(s) && { id: 'ears', done: (did.ears ?? 0) > 0, min: 3, ...ears(s, day) },
    sayable(s).length >= 5 && had > 0 && { id: 'speak', done: (did.speak ?? 0) > 0, name: 'Say ten sentences', min: 3 },
    ...[stories.find((x) => !s.heard.includes(x.id) && s.done[`u${x.unit}-3`])].map((x) => (x && day % 2 === 0) || did.story ? { id: 'story' as const, done: (did.story ?? 0) > 0, name: x ? `Story: ${x.en}` : 'A story', mode: x?.id, min: 4 } : false),
    had >= 4 && { id: 'quiz', done: (did.quiz ?? 0) > 0, name: 'Ten questions picked for you', min: 3 },
  ]
  return list.filter((x): x is Todo => !!x)
}
/** The next piece of ear training: the sounds first, then whatever is weakest or least recent. */
function ears(s: State, day: number): { name: string; mode: string } {
  const step = sounds.steps.findIndex((_, i) => !s.heard.includes(`s-${i}`))
  if (step >= 0 && !(today(s).did?.ears)) return { name: `Sounds: ${sounds.steps[step].name.toLowerCase()}`, mode: `s:${step}` }
  if (step === 0) return { name: 'The four tones', mode: 'one' }
  const modes: [string, string][] = [['Tone training', 'one'], ['Two tones together', 'pair'], ['Sounds that trip you up', 'sound'], ['Tones inside words', 'word'], ['Tones that change', 'rule']]
  const [name, mode] = modes[day % modes.length]
  return { name, mode }
}
/** Minutes the rest of today should take, from what's still open. */
export const minutes = (list: Todo[]) => list.filter((x) => !x.done).reduce((a, x) => a + x.min, 0)
export function reset() { state = fresh(); set({}) }
export const exportData = () => JSON.stringify(state, null, 2)
/** Reads a saved copy. Nothing changes until it is handed to `restore`. */
export function readCopy(text: string): State | null {
  try {
    const x = JSON.parse(text) as Partial<State>, map = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
    if (!map(x) || !map(x.cards) || !map(x.days) || !map(x.done)) return null
    const base = fresh() as Record<string, unknown>, out: Record<string, unknown> = { ...base }
    // Only what the course knows, and only in the shape it expects.
    for (const [k, v] of Object.entries(x)) if (k in base && typeof v === typeof base[k] && Array.isArray(v) === Array.isArray(base[k])) out[k] = v
    out.cards = Object.fromEntries(Object.entries(x.cards!).filter(([, c]) => map(c) && Number.isFinite(c.due) && Number.isFinite(c.ivl)))
    return { ...(out as State), onboarded: true }
  } catch { return null }
}
export function restore(s: State) { set(s) }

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
  s.heard = [...s.heard, 'first-tones']; s.spoken = [[21, 2, 0, 3], [1, 15, 6, 0], [0, 7, 13, 2], [2, 0, 0, 24]]; s.voice = { mid: 9, n: 40 }
  s.results = [{ level: 1, date: Date.now() - 9 * DAY, right: 27, total: 40 }, { level: 1, date: Date.now() - 2 * DAY, right: 33, total: 40 }]
  return s
}
