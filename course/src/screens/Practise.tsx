import { motion } from 'motion/react'
import { useStore } from '../store'
import { Art } from '../ui'
import type { Go, Page } from '../App'

const ITEMS: [Page, string, string, string, string][] = [
  ['quiz', 'Quiz', 'Questions that get harder as you do better', 'quiz', 'green wide'],
  ['tones', 'Tones', 'Hear them, name them, say them', 'tones', 'pink'],
  ['mistakes', 'Mistakes', '', 'oops', 'sage'],
  ['speak', 'Speak', 'Say it before the clock runs out', 'run', 'orange'],
  ['listen', 'Hands free', 'Sentences read out while you walk', 'listen', 'pink'],
  ['stories', 'Stories', '13 short conversations', 'story', 'green wide'],
  ['culture', 'Culture', 'Festivals, food, places and old stories', 'lantern', 'orange wide'],
  ['phrases', 'Survival phrases', 'What to say when you’re stuck', 'street', 'sage'],
  ['grammar', 'Grammar', 'How sentences fit together', 'blocks', 'cream'],
  ['exams', 'Exams', 'HSK 1 and 2 practice papers', 'exam', 'orange'],
  ['library', 'Library', 'Real books, news and footage', 'search', 'pink'],
  ['watch', 'Lesson videos', 'With notes beside them', 'today', 'cream'],
  ['mind', 'What you know', 'A map of every word', 'mind', 'green'],
]
export function Practise({ go }: { go: Go }) {
  const slips = useStore((s) => Object.keys(s.slips).length)
  return <div className="page"><h1>Practise</h1><p className="scrawl">pick anything, it all counts</p>
    <div className="hub">{ITEMS.map(([p, t, d, a, c], i) => <motion.button key={p} className={c} onClick={() => go({ t: 'page', page: p })} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.035, type: 'spring', stiffness: 260, damping: 24 }} whileTap={{ scale: 0.96 }}>
      <span><b>{t}</b><small>{p === 'mistakes' ? (slips ? `${slips} to fix` : 'Nothing to fix') : d}</small></span><Art name={a} /></motion.button>)}</div></div>
}
