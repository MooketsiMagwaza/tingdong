import { allWords, words } from './content.ts'
import { shuffle } from './lesson.ts'
import { recall } from './mind.ts'
import { cardWord, dueAll, get, newWords, wordOf, type FlowSet } from './store.ts'

/** Words to go through. "For me" has what is due, then what is shaky, with a new one now and then. */
export function deck(src: FlowSet['src'], s = get()): string[] {
  const met = Object.keys(s.cards).filter((h) => words[h]), by = [...met].sort((a, b) => recall(s, a, Date.now()) - recall(s, b, Date.now()))
  if (src === '1' || src === '2') return shuffle(allWords.filter((w) => String(w.l) === src).map((w) => w.h))
  if (src === 'all') return shuffle(allWords.map((w) => w.h))
  if (src === 'new') return newWords(s, 491)
  if (src === 'weak') return [...new Set([...Object.keys(s.slips).filter((h) => words[h]), ...by])]
  const first = [...new Set([...dueAll(s).map(wordOf), ...by])].filter((h) => cardWord(s, h)), fresh = newWords(s, 491), out: string[] = []
  if (!first.length) return fresh
  first.forEach((h, i) => { out.push(h); if (i % 4 === 3 && fresh.length) out.push(fresh.shift()!) })
  return [...out, ...fresh]
}
