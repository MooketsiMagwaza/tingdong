import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { build, hear, shuffle, type Exercise } from '../lesson'
import { grammar, type Grammar } from '../more'
import { reached, useStore } from '../store'
import { nodes } from '../content'
import { Button, Icon, Ruby, Say, Seg, Sub } from '../ui'
import type { Go } from '../App'

const drill = (list: Grammar[]): Exercise[] => shuffle(list.flatMap((g) => g.eg.map((s, i) => (i % 3 === 2 ? hear(s, Math.random) : build(s, Math.max(3, g.u), Math.random)))))
export const Point = ({ g }: { g: Grammar }) => <><p>{g.tip}</p>{g.eg.map((s) => <div className="example" key={s.a}><Ruby s={s} /><p>{s.en}</p><Say small a={s.a} label="Example" /></div>)}</>
export function GrammarPage({ go, onBack }: { go: Go; onBack: () => void }) {
  const at = useStore((s) => nodes[reached(s)].unit), [lv, setLv] = useState<1 | 2>(at > 15 ? 2 : 1), [open, setOpen] = useState(''), list = grammar.filter((g) => (g.u <= 15 ? 1 : 2) === lv), met = grammar.filter((g) => g.u <= at)
  return <Sub title="Grammar" art="blocks" note="Chinese words never change their endings. Order does all the work." onBack={onBack}>
    <Button icon="check" onClick={() => go({ t: 'quizrun', plan: { name: 'Grammar', pool: [], skills: [], count: 10, fixed: drill(met.slice(-14)).slice(0, 10), step: 'quiz' } })}>Build ten sentences</Button>
    <Seg label="Level" value={lv} options={[[1, 'HSK 1'], [2, 'HSK 2']]} onPick={setLv} />
    <ul className="fold">{list.map((g) => { const id = g.u + g.title, on = open === id; return <motion.li layout="position" key={id} className={on ? 'on' : ''}><button aria-expanded={on} onClick={() => setOpen(on ? '' : id)}><b>{g.title}</b><small>{g.name}</small><motion.i animate={{ rotate: on ? 90 : 0 }}><Icon n="arrow" size={20} /></motion.i></button>
      <AnimatePresence initial={false}>{on && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}><div className="fold-in"><Point g={g} /><button className="pill" onClick={() => go({ t: 'quizrun', plan: { name: g.name, pool: [], skills: [], count: 9, fixed: drill([g]) } })}>Build these</button></div></motion.div>}</AnimatePresence></motion.li> })}</ul></Sub>
}
