import { createEmptyCard, fsrs, Rating, State } from 'ts-fsrs'

/** `s` and `d` are the spacing model's stability (days) and difficulty (1 to 10). Older cards get them on their next review. */
export type Card = { due: number; ivl: number; ease: number; reps: number; lapses: number; s?: number; d?: number; last?: number }
export type Grade = 'again' | 'hard' | 'good' | 'easy'
export const DAY = 86_400_000
const model = fsrs({ enable_short_term: false, request_retention: 0.9, maximum_interval: 180 })
const RATE = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const

export const newCard = (now: number): Card => ({ due: now, ivl: 0, ease: 2.4, reps: 0, lapses: 0 })
const lastOf = (c: Card) => c.last ?? c.due - c.ivl * DAY

/** Spacing by FSRS. `again` keeps the card due so it comes back in the same session. */
export function review(card: Card, grade: Grade, now: number): Card {
  const seen = card.s ?? (card.ivl > 0 ? card.ivl : 0)
  const from = seen ? { ...createEmptyCard(new Date(now)), state: State.Review, stability: seen, difficulty: card.d ?? Math.min(10, Math.max(1, 5 + (2.4 - card.ease) * 5)), scheduled_days: card.ivl, reps: card.reps, lapses: card.lapses, last_review: new Date(Math.min(now, lastOf(card))) } : createEmptyCard(new Date(now))
  const { card: to } = model.next(from, new Date(now), RATE[grade])
  const next = { ...card, s: to.stability, d: to.difficulty, last: now, reps: card.reps + 1 }
  if (grade === 'again') return { ...next, ivl: 0, due: now, lapses: card.lapses + 1 }
  const ivl = Math.max(1, to.scheduled_days)
  return { ...next, ivl, due: startOfDay(now) + ivl * DAY }
}
export const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime() }

/** How likely the word is still in memory: 1 straight after a review, 0.9 when the card falls due. */
export function memory(c: Card | undefined, now: number) {
  if (!c) return 0
  const s = Math.max(0.3, c.s ?? c.ivl), days = Math.max(0, (now - lastOf(c)) / DAY)
  return (1 + (Math.pow(0.9, -1 / 0.1542) - 1) * days / s) ** -0.1542
}

/** 0 not met, 1 new, 2 learning, 3 familiar, 4 solid. */
export const strength = (c?: Card) => (!c ? 0 : c.ivl < 1 ? 1 : c.ivl < 5 ? 2 : c.ivl < 16 ? 3 : 4)
export const inWords = (ivl: number) => (ivl === 0 ? 'soon' : ivl === 1 ? '1 day' : ivl < 30 ? `${ivl} days` : `${Math.round(ivl / 30)} mo`)
