import { motion } from 'motion/react'
import { useState } from 'react'
import { cue } from '../audio'
import { nodeIndex, units } from '../content'
import { ask, begin, EACH, settled, step, unitOf, type Place as At } from '../place'
import { addKnown, set } from '../store'
import { Art, Button, Icon, Meter, useBack } from '../ui'
import { Body } from './Lesson'

/** A short check of what is known already. "I don't know" is a fair answer, so nobody lands too far on by luck. */
export function Place({ onExit }: { onExit: () => void }) {
  const [at, setAt] = useState<At>(begin), [qs, setQs] = useState(() => ask(at)), [i, setI] = useState(0), [right, setRight] = useState(0), [asked, setAsked] = useState(0), [picked, setPicked] = useState(false), [end, setEnd] = useState<number>()
  useBack(true, onExit)
  const next = (ok: boolean) => {
    const got = right + (ok ? 1 : 0), left = EACH - i - 1
    setAsked(asked + 1); setPicked(false)
    // Stop a round as soon as its result is certain.
    if (got < 4 && got + left >= 4) { setRight(got); setI(i + 1); return }
    const p = step(at, got)
    if (settled(p)) { cue('done'); return setEnd(unitOf(p)) }
    setAt(p); setQs(ask(p)); setI(0); setRight(0)
  }
  if (end) { const u = units[end - 1], known = units.slice(0, end - 1).flatMap((x) => x.words)
    return <div className="full end"><Art name={end > 1 ? 'done' : 'today'} className="end-art" /><h1>Start at unit {end}</h1><p className="scrawl">{u.title} <span lang="zh-CN">{u.zh}</span></p><p>{end > 1 ? `The ${known.length} words before it go into your flashcards, spread over two weeks, so gaps show up by themselves.` : 'From the beginning, then. That’s the best place to get the sounds right.'}</p>
      <Button onClick={() => { set({ skipTo: end > 1 ? nodeIndex[`u${end}-0`] : 0 }); addKnown(known); onExit() }}>{end > 1 ? `Start at unit ${end}` : 'Start here'}</Button>{end > 1 && <button className="later" onClick={() => { set({ skipTo: 0 }); onExit() }}>I’d rather begin from zero</button>}</div> }
  const ex = qs[i]
  return <div className="full lesson"><header className="lesson-top"><button onClick={onExit} aria-label="Leave"><Icon n="close" size={26} /></button><Meter v={Math.min(0.95, asked / 20)} label="Progress" /></header>
    <motion.div key={asked} className="stage-area" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}>
      <Body ex={ex} locked={picked} next={() => {}} judge={(v) => { if (picked) return; setPicked(true); cue(v.ok ? 'right' : 'wrong'); setTimeout(() => next(v.ok), 900) }} /></motion.div>
    <div className="push" /><button className="later" disabled={picked} onClick={() => next(false)}>I don’t know this one</button></div>
}
