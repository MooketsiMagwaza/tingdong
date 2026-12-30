import raw from './data/content.json'

export type Word = { h: string; p: string; g: string; u: number; l: 1 | 2; a: string; t: number[]; say?: string; f: number }
export type Sentence = { t: string[]; p: string[]; en: string; a: string }
export type Unit = { n: number; title: string; zh: string; blurb: string; tip: string; level: 1 | 2; words: string[]; sentences: Sentence[] }
export type Question = { q: string; o: string[]; text?: string; write?: boolean; lines?: { who: string; zh: string; a: string }[] }
export type Exam = { level: 1 | 2; minutes: number; pass_: number; sections: { title: string; how: string; qs: Question[] }[] }

export type Story = { id: string; unit: number; zh: string; en: string; lines: ({ who: string; t: string[]; p: string[]; en: string; a: string } | { q: string; o: string[] })[] }

const data = raw as unknown as { stories: Story[]; units: Unit[]; words: Record<string, Word>; exams: Exam[] }
export const units = data.units
export const words = data.words
export const exams = data.exams
export const stories = data.stories
export const allWords = Object.values(words)
/** Share of what people say in film and television that is made of these words. */
export const share = (list: Iterable<string>) => [...new Set(list)].reduce((a, h) => a + (words[h]?.f ?? 0), 0) / 1e6

export type NodeKind = 'lesson' | 'cards' | 'check'
export type PathNode = { id: string; unit: number; kind: NodeKind; part: number; words: string[]; label: string }

/** Each unit: four lessons, a card session, then a checkpoint. */
export const PARTS = 4
export const cut = (u: Unit, i: number) => Math.round((u.words.length * i) / PARTS)
export const nodes: PathNode[] = units.flatMap((u) => {
  const lessons: PathNode[] = Array.from({ length: PARTS }, (_, i) => ({
    id: `u${u.n}-${i}`, unit: u.n, kind: 'lesson' as const, part: i,
    words: u.words.slice(cut(u, i), cut(u, i + 1)), label: `Lesson ${i + 1}`,
  }))
  return [
    ...lessons.slice(0, 2),
    { id: `u${u.n}-cards`, unit: u.n, kind: 'cards' as const, part: 0, words: u.words.slice(0, cut(u, 2)), label: 'Flashcards' },
    ...lessons.slice(2),
    { id: `u${u.n}-check`, unit: u.n, kind: 'check' as const, part: 0, words: u.words, label: 'Checkpoint' },
  ]
})
export const nodeIndex = Object.fromEntries(nodes.map((n, i) => [n.id, i]))
export const firstHsk2 = nodes.findIndex((n) => units[n.unit - 1].level === 2)
