import { motion } from 'motion/react'
import { useState } from 'react'
import { play } from '../audio'
import { sounds } from '../more'
import { useStore } from '../store'
import { Button, Icon, Mark, Shadow, Sub, useBack } from '../ui'
import type { Go } from '../App'

/** How Mandarin is spelled and said, in eight short steps. Each ends with a round of listening. */
export function Sounds({ at, go, onBack }: { at?: number; go: Go; onBack: () => void }) {
  const [open, setOpen] = useState<number | null>(at ?? null), [on, setOn] = useState(''), heard = useStore((s) => s.heard)
  const close = () => { setOn(''); if (at !== undefined) onBack(); else setOpen(null) }
  useBack(open !== null, close)
  if (open === null) return <Sub title="Sounds" art="tones" note="Pinyin uses our letters, but not always for our sounds. Learn these first and every word gets easier." onBack={onBack}>
    {sounds.steps.map((s, i) => <button key={s.name} className="game" onClick={() => setOpen(i)}><span><b>{i + 1}. {s.name}</b><small>{s.items.map((x) => x[0]).join('  ')}</small></span>{heard.includes(`s-${i}`) ? <Mark ok size={30} still /> : <Icon n="arrow" />}</button>)}</Sub>
  const s = sounds.steps[open], it = s.items.find((x) => x[0] === on)
  return <Sub title={s.name} note={s.tip} onBack={close}>
    <div className="sound-grid">{s.items.map(([x, a, how]) => <motion.button key={x} className={on === x ? 'on' : ''} whileTap={{ scale: 0.94 }} onClick={() => { setOn(x); void play(`syllables/${a}`) }}><b>{x}</b><small>{how}</small></motion.button>)}</div>
    {it ? <Shadow key={it[0]} a={`syllables/${it[1]}`} /> : <p className="hint center">Tap one, listen, and say it after the voice.</p>}
    <Button icon="sound" onClick={() => go({ t: 'tonerun', mode: `s:${open}` })}>Can you tell them apart?</Button>
    {open + 1 < sounds.steps.length && at === undefined && <button className="later" onClick={() => { setOn(''); setOpen(open + 1) }}>Next: {sounds.steps[open + 1].name}</button>}</Sub>
}
