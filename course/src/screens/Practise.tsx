import { motion } from 'motion/react'
import { useStore } from '../store'
import { Art } from '../ui'
import type { Go, Page } from '../App'

type Tile = [Page, string, string, string, string]
const GROUPS: [string, Tile[]][] = [
  ['Test yourself', [
    ['quiz', 'Quiz', 'Questions that get harder as you do better', 'quiz', 'green wide'],
    ['mistakes', 'Mistakes', '', 'oops', 'sage'],
    ['pairs', 'Pairs', 'One minute, as many as you can', 'today', 'orange'],
    ['exams', 'Exams', 'HSK 1 and 2 practice papers', 'exam', 'pink wide'],
  ]],
  ['Listen and speak', [
    ['sounds', 'Sounds', 'What pinyin letters really say', 'listen', 'pink'],
    ['tones', 'Tones', 'Hear them, name them, say them', 'tones', 'green'],
    ['speak', 'Speak', 'Whole sentences, out loud', 'run', 'orange'],
    ['listen', 'Hands free', 'Sentences read out while you walk', 'desk', 'sage'],
    ['phrases', 'Survival phrases', 'What to say when you’re stuck', 'street', 'cream wide'],
  ]],
  ['Read and explore', [
    ['stories', 'Stories', '13 short conversations', 'story', 'green wide'],
    ['culture', 'Culture', 'Festivals, food, places and old stories', 'lantern', 'orange wide'],
    ['grammar', 'Grammar', 'How sentences fit together', 'blocks', 'cream'],
    ['library', 'Library', 'Real books, news and footage', 'search', 'pink'],
    ['watch', 'Lesson videos', 'With notes beside them', 'today', 'cream'],
    ['mind', 'What you know', 'A map of every word', 'mind', 'sage'],
  ]],
]
export function Practise({ go }: { go: Go }) {
  const slips = useStore((s) => Object.keys(s.slips).length)
  return <div className="page"><h1>Practise</h1><p className="scrawl">pick anything, it all counts</p>
    {GROUPS.map(([name, items], g) => <section key={name} className="hub-group"><h2>{name}</h2><div className="hub">{items.map(([p, t, d, a, c], i) => <motion.button key={p} className={c} onClick={() => go({ t: 'page', page: p })} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (g * 3 + i) * 0.035, type: 'spring', stiffness: 260, damping: 24 }} whileTap={{ scale: 0.96 }}>
      <span><b>{t}</b><small>{p === 'mistakes' ? (slips ? `${slips} to fix` : 'Nothing to fix') : d}</small></span><Art name={a} /></motion.button>)}</div></section>)}</div>
}
