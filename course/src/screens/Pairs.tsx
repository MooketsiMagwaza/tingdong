import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { cue, play, stop } from '../audio'
import { units, words, type Word } from '../content'
import { clash, shuffle } from '../lesson'
import { addXp, answer, get, keepScore, useStore } from '../store'
import { Button, Digits, Icon, Meter, Ring, Sub, useBack } from '../ui'

const SECS = 60, ROWS = 5
/** Five words at once whose meanings can't be mixed up, so each has one partner. */
function deal(used: Set<string>, keep: Word[] = [], n = ROWS): Word[] {
  const met = Object.keys(get().cards).filter((h) => words[h]).map((h) => words[h]), pool = shuffle(met.length >= 10 ? met : units.slice(0, 2).flatMap((u) => u.words.map((h) => words[h])))
  const out: Word[] = []
  for (const w of [...pool.filter((x) => !used.has(x.h)), ...pool]) if (out.length < n && ![...keep, ...out].some((o) => clash(o, w))) out.push(w)
  out.forEach((w) => used.add(w.h))
  return out
}

/** A minute against the clock. Quick matching keeps words fresh but proves little, so only the misses are counted. */
export function Pairs({ onBack }: { onBack: () => void }) {
  const [on, setOn] = useState(false), best = useStore((s) => Math.max(0, ...s.scores.filter((x) => x.name === 'Pairs').map((x) => x.right)))
  if (on) return <Round onBack={() => setOn(false)} />
  return <Sub title="Pairs" art="quiz" note="One minute. Match as many words as you can." onBack={onBack}><p>Uses the words you’ve met. A wrong pair goes on your mistakes list. Right ones don’t raise your level, because matching is easier than remembering.</p>{best > 0 && <p className="scrawl">your best is {best}</p>}<Button icon="play" onClick={() => setOn(true)}>Start the clock</Button></Sub>
}
function Round({ onBack }: { onBack: () => void }) {
  const used = useRef(new Set<string>()), [left, setLeft] = useState<Word[]>(() => deal(used.current)), [right, setRight] = useState(() => shuffle(left)), [a, setA] = useState<string>(), [b, setB] = useState<string>(), [bad, setBad] = useState(false), [n, setN] = useState(0), [miss, setMiss] = useState(0), [t, setT] = useState(SECS), end = useRef(Date.now() + SECS * 1000), over = t === 0
  useBack(true, onBack)
  useEffect(() => { if (over) return; const k = setInterval(() => setT(Math.max(0, Math.ceil((end.current - Date.now()) / 1000))), 200); return () => clearInterval(k) }, [over])
  useEffect(() => { if (over) { stop(); cue('done'); keepScore('Pairs', n, n + miss); addXp(Math.min(15, n)) } }, [over])
  const pick = (side: 'a' | 'b', h: string) => {
    if (bad || over) return
    if (side === 'a') void play(words[h].a)
    const x = side === 'a' ? h : a, y = side === 'b' ? h : b
    setA(x); setB(y)
    if (!x || !y) return
    if (x === y) {
      cue('right'); setN(n + 1); setA(undefined); setB(undefined)
      const [w] = deal(used.current, left.filter((o) => o.h !== x), 1)
      if (w) { setLeft(left.map((o) => (o.h === x ? w : o))); setRight(right.map((o) => (o.h === x ? w : o))) }
    } else { cue('wrong'); setMiss(miss + 1); answer(false, x, 'meaning', y, 0.4); setBad(true); setTimeout(() => { setBad(false); setA(undefined); setB(undefined) }, 600) }
  }
  if (over) return <div className="full end"><Ring pct={Math.min(100, (n / 25) * 100)}><h1><Digits n={n} /></h1></Ring><h1>{n} pairs</h1><p className="scrawl">{miss ? `${miss} mixed up` : 'and not one mix-up'}</p><Button onClick={onBack}>Done</Button></div>
  const cls = (h: string, sel?: string) => `option ${sel === h ? (bad ? 'wrong' : 'picked') : ''}`
  return <div className="full lesson"><header className="lesson-top"><button onClick={onBack} aria-label="Leave"><Icon n="close" size={26} /></button><Meter v={t / SECS} label="Time left" /><span className="lives">{t} s</span></header>
    <h2 className="ask">{n ? `${n} so far` : 'Match the pairs'}</h2><div className="match fast"><div>{left.map((w) => <motion.button key={w.h} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} whileTap={{ scale: 0.95 }} className={cls(w.h, a)} onClick={() => pick('a', w.h)}><b lang="zh-CN">{w.h}</b></motion.button>)}</div><div>{right.map((w) => <motion.button key={w.h} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} whileTap={{ scale: 0.95 }} className={cls(w.h, b)} onClick={() => pick('b', w.h)}>{w.g}</motion.button>)}</div></div></div>
}
