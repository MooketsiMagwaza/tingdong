import { units, words } from './content.ts'
import { choose, shuffle, type Exercise } from './lesson.ts'

/** Finds the unit to begin at by halving: five questions around the middle, then up or down. */
export type Place = { lo: number; hi: number; mid: number }
export const EACH = 5, PASS = 4
export const begin = (): Place => ({ lo: 1, hi: 26, mid: 8 })
/** `lo` is the first unit not yet shown to be known. Done when nothing is left between the two. */
export function step(p: Place, right: number): Place {
  const lo = right >= PASS ? p.mid + 1 : p.lo, hi = right >= PASS ? p.hi : p.mid
  return { lo, hi, mid: Math.floor((lo + hi) / 2) }
}
export const settled = (p: Place) => p.lo >= p.hi
/** The unit to begin at. Someone who knows it all begins at the last one. */
export const unitOf = (p: Place) => Math.min(25, p.lo)
export function ask(p: Place, rnd = Math.random): Exercise[] {
  const near = shuffle([...new Set([p.mid, Math.max(1, p.mid - 1)])].flatMap((n) => units[n - 1].words).filter((h) => words[h].h.length > 1 || !words[h].say), rnd)
  return near.slice(0, EACH).map((h, i) => choose(words[h], (['meaning', 'listen', 'meaning', 'hanzi', 'listen'] as const)[i], rnd))
}
