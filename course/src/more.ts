import rawMore from './data/more.json'
import rawLib from './data/library.json'
import rawFoot from './data/footage.json'
import { units, words, type Sentence } from './content.ts'

/** `s` is the file name of a human recording of the syllable, when there is one. */
export type Char = { c: string; p: string; g: string; u: number; hook: string; s?: string; parts: [string, string][]; /** The part that gives the sound, and how it is said alone. */ by?: [string, string] }
export type SoundStep = { name: string; tip: string; items: [string, string, string][] }
export type Block = { c: string; g: string; tip: string; eg: string[] }
export type Line = Omit<Sentence, 'e'>
export type Grammar = { u: number; title: string; name: string; tip: string; eg: Line[]; form: string; why: string; slip: { wrong: string; right: string; note: string } }
export type Drill = { u: number; title: string; zh: string; lines: Line[] }
export type Phrase = { h: string; p: string; en: string; a: string }
export type Real = Line & { u: number; id: number; by: string; eid: number; eby: string }
export type Book = { id: string; zh: string; en: string; text: string; art: string; tr: string; clips: number; pages: { zh: string; en: string; n: number }[] }
export type Footage = { id: string; title: string; by: string; s: number; words: string[]; src: string; pic: string; page: string }

const more = rawMore as unknown as { chars: Record<string, Char>; blocks: { title: string; items: Block[] }[]; grammar: Grammar[]; drills: Drill[]; phrases: { title: string; zh: string; note: string; items: Phrase[] }[]; real: Real[]; sounds: { sets: string[]; steps: SoundStep[]; pairs: { name: string; tip: string; pairs: [string, string][] }[] } }
export const { chars, blocks, grammar, drills, phrases, real, sounds } = more
export const books = rawLib as unknown as Book[]
export const footage = rawFoot as Footage[]
export const charList = Object.values(chars)
export const charLevel = (c: Char) => (units[c.u - 1].level)
export const wordsWith = (c: string) => Object.values(words).filter((w) => w.h.includes(c))

/** Every sentence that shows a word in use: the course's own first, then real ones from Tatoeba. */
const uses: Record<string, (Line & { id?: number })[]> = {}
for (const s of [...units.flatMap((u) => u.sentences), ...real, ...grammar.flatMap((g) => g.eg), ...drills.flatMap((d) => d.lines)]) for (const t of new Set(s.t)) if (words[t]) (uses[t] ??= []).push(s)
export const examples = (h: string) => uses[h] ?? []
