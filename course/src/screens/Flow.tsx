import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cue, say, stop } from '../audio'
import { words, type Word } from '../content'
import { canHear, Told, useEar } from '../ear'
import { chars, examples } from '../more'
import { deck } from '../flow'
import { addCards, addXp, answer, cardWord, get, gradeCard, keepScore, set, useStore, type FlowSet } from '../store'
import { Art, Button, Digits, Icon, Ruby, Seg, Sheet, useBack } from '../ui'

const SRC: [FlowSet['src'], string][] = [['mix', 'For me'], ['new', 'New words'], ['weak', 'Shaky ones'], ['1', 'HSK 1'], ['2', 'HSK 2'], ['all', 'All 491']]
const COLOURS = ['c-cream', 'c-amber', 'c-pink', 'c-leaf', 'c-peach']

/**
 * Words one after another, made for one thumb: swipe up for the next, tap for the meaning, everything else low down.
 * Nothing is asked. A due card counts as reviewed only when its meaning was looked at and it wasn't marked as missed.
 */
export function Flow({ onExit }: { onExit: () => void }) {
  const cfg = useStore((s) => s.flow), change = (p: Partial<FlowSet>) => set((s) => ({ flow: { ...s.flow, ...p } }))
  const [run, setRun] = useState(0), [list, setList] = useState(() => deck(cfg.src)), [i, setI] = useState(0), [open, setOpen] = useState<Record<number, boolean>>({}), [missed, setMissed] = useState<Record<number, boolean>>({}), [tune, setTune] = useState(false), [left, setLeft] = useState(cfg.mins * 60), [end, setEnd] = useState(false), [tip, setTip] = useState(() => !get().scores.some((x) => x.name === 'Flow'))
  const box = useRef<HTMLDivElement>(null), seen = useRef(new Set<number>()), at = useRef(0), began = useRef(0), looked = useRef<Record<number, boolean>>({}), bad = useRef<Record<number, boolean>>({}), wait = useRef<ReturnType<typeof setTimeout>>(undefined)
  const w = cardWord(get(), list[i] ?? '') as Word | undefined, ear = useEar(w), hear = canHear(w), busy = ear.phase !== 'idle'
  const total = seen.current.size, fresh = useMemo(() => (end ? [...new Set([...seen.current].map((k) => list[k]).filter((h) => words[h] && !get().cards[h]))] : []), [end])
  const wrong = [...new Set(Object.keys(missed).filter((k) => missed[+k]).map((k) => list[+k]))]
  const again = (src = cfg.src, mins = cfg.mins) => { stop(); clearTimeout(wait.current); seen.current.clear(); looked.current = {}; bad.current = {}; at.current = 0; began.current = 0; setOpen({}); setMissed({}); setList(deck(src)); setI(0); setLeft(mins * 60); setEnd(false); setRun((n) => n + 1); box.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) }
  const done = () => { if (end) return; stop(); ear.clear(); settle(at.current); if (!seen.current.size) return onExit(); cue('done'); const n = seen.current.size; keepScore('Flow', n - Object.keys(bad.current).length, n); addXp(Math.min(20, Math.ceil(n / 3))); setEnd(true) }
  useBack(true, () => { if (tune) setTune(false); else if (end) onExit(); else done() })
  useEffect(() => () => { stop(); clearTimeout(wait.current) }, [])

  /** What leaving a card means for it. */
  const settle = (k: number) => {
    const h = list[k]; if (!h || seen.current.has(k)) return
    seen.current.add(k); if (!began.current) began.current = Date.now()
    if (looked.current[k] && !bad.current[k] && get().cards[h]?.due <= Date.now()) gradeCard(h, 'good')
  }
  const reach = (k: number) => { if (k === at.current) return; if (k > at.current) for (let j = at.current; j < k; j++) settle(j); at.current = k; setI(k); setTip(false) }
  const scroll = () => { const b = box.current; if (b) reach(Math.min(list.length - 1, Math.max(0, Math.round(b.scrollTop / b.clientHeight)))) }
  const go = (d: 1 | -1) => { const b = box.current; if (!b) return; if (d > 0 && at.current >= list.length - 1) return done(); b.scrollTo({ top: (at.current + d) * b.clientHeight, behavior: 'smooth' }) }
  const show = (k = at.current) => { looked.current[k] = true; setOpen((o) => ({ ...o, [k]: !o[k] })) }
  const hearIt = () => { if (w) void say(w.a, w.h) }
  const miss = () => {
    const k = at.current, h = list[k]; if (bad.current[k]) return
    bad.current[k] = true; looked.current[k] = true; setMissed((m) => ({ ...m, [k]: true })); setOpen((o) => ({ ...o, [k]: true })); answer(false, h, 'meaning', undefined, 0.6)
    // It comes round again in a moment, and at the end of the deck.
    setList((l) => [...l.slice(0, k + 6), h, ...l.slice(k + 6)])
  }
  // Each word is said as it arrives. When it is the sound that is asked for it always is.
  useEffect(() => { if (end || tune || !w) return; const t = setTimeout(() => { if (cfg.sound || cfg.front === 'ear') hearIt() }, 260); return () => clearTimeout(t) }, [i, run, end])
  // Rolling: heard, a moment to think, the meaning, and on.
  useEffect(() => {
    if (!cfg.roll || end || tune || busy) return
    const a = setTimeout(() => { if (!looked.current[at.current]) { show(); if (!cfg.sound) hearIt() } }, 2600), b = setTimeout(() => go(1), 5200)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [i, cfg.roll, end, tune, busy, run])
  useEffect(() => {
    if (!cfg.mins || end || tune || busy) return
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000); return () => clearInterval(t)
  }, [cfg.mins, end, tune, busy, run])
  useEffect(() => { if (cfg.mins && left === 0 && !end) { seen.current.size || settle(at.current); done() } }, [left])
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (end || tune || (e.target instanceof HTMLButtonElement && [' ', 'Enter'].includes(e.key))) return
      const f = ({ ArrowUp: () => go(-1), ArrowDown: () => go(1), ' ': () => show(), Enter: () => go(1), p: hearIt, m: () => hear && void ear.start(), x: miss } as Record<string, () => void>)[e.key]; if (f) { e.preventDefault(); f() } }
    addEventListener('keydown', on); return () => removeEventListener('keydown', on)
  })

  if (end) { const mins = Math.max(0.25, (Date.now() - (began.current || Date.now())) / 60000), best = Math.max(0, ...get().scores.filter((x) => x.name === 'Flow').slice(0, -1).map((x) => x.total))
    return <div className="full end"><Art name={total > best && best ? 'trio_finish' : total >= 40 ? 'goose_run' : 'cat_timer'} className="end-art" /><h1><Digits n={total} /> words</h1><p className="scrawl">{total > best && best ? 'your longest yet!' : cfg.mins && !left ? `in ${cfg.mins} minute${cfg.mins > 1 ? 's' : ''}` : mins >= 1 ? `in ${Math.round(mins)} minute${Math.round(mins) === 1 ? '' : 's'}` : 'a quick one'}</p>
      {wrong.length > 0 && <><p>Coming back to you tomorrow:</p><div className="chips center">{wrong.slice(0, 12).map((h) => <span className="chip" key={h}><b lang="zh-CN">{h}</b>{cardWord(get(), h)?.g.split(/[;,]/)[0]}</span>)}</div></>}
      <Button icon="again" onClick={() => again()}>Keep going</Button><Keep list={fresh} /><button className="later" onClick={onExit}>That’s enough</button></div> }
  const h = box.current?.clientHeight
  return <div className={`flow ${cfg.left ? 'left' : ''}`}>
    <header className="flow-top"><button onClick={done} aria-label="Finish"><Icon n="close" size={26} /></button><span>{cfg.mins ? <b className={left <= 10 ? 'soon' : ''}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b> : null}<small>{i ? `${i} done` : SRC.find(([k]) => k === cfg.src)![1]}</small></span><button onClick={() => { stop(); setTune(true) }} aria-label="Settings"><Icon n="tune" size={24} /></button></header>
    <div className="flow-list" ref={box} onScroll={scroll} key={run}>{list.map((x, k) => { const near = Math.abs(k - i) < 3, v = near ? (cardWord(get(), x) as Word | undefined) : undefined
      return <section key={k} className={`flow-card ${COLOURS[k % COLOURS.length]}`} aria-hidden={k !== i} inert={k !== i} style={h ? { height: h } : undefined}>{v && <Face w={v} front={cfg.front} open={!!open[k]} onTap={() => show(k)} />}</section> })}</div>
    <AnimatePresence>{tip && i === 0 && <motion.p className="flow-tip" initial={{ opacity: 0 }} animate={{ opacity: 1, y: [0, -10, 0] }} exit={{ opacity: 0 }} transition={{ y: { repeat: Infinity, duration: 1.8 } }}>tap for the meaning, swipe up for the next</motion.p>}</AnimatePresence>
    <AnimatePresence>{w && ear.take && <motion.div className="flow-told" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}><Told w={w} take={ear.take} /><div className="flow-both"><button className="pill" onClick={() => void ear.both()}><Icon n="play" size={18} /> Hear both</button><button className="pill" onClick={ear.clear}>Close</button></div></motion.div>}</AnimatePresence>
    {ear.phase === 'no' && <p className="flow-told hint">The microphone isn’t available. Allow it in the settings of your phone or browser.</p>}
    <div className="reach"><button className={`t-miss ${missed[i] ? 'on' : ''}`} onClick={miss}><Icon n="again" size={24} /><small>{missed[i] ? 'Will return' : 'Missed it'}</small></button>
      <button className={`t-mic ${ear.phase === 'rec' ? 'hot' : ''}`} disabled={!hear || ear.phase === 'think'} onClick={() => void ear.start()} style={{ ['--l' as string]: ear.level }}><Icon n={ear.phase === 'rec' ? 'stop' : 'mic'} size={26} fill={ear.phase === 'rec'} /><small>{ear.phase === 'rec' ? 'Listening' : 'Say it'}</small></button>
      <button className="t-play" onClick={hearIt}><Icon n="sound" size={34} /><small>Hear it</small></button>
      <button className="t-next" onClick={() => go(1)}><Icon n="up" size={34} /><small>Next</small></button></div>
    <Sheet open={tune} onClose={() => setTune(false)} label="Flow settings"><h2>How it runs</h2>
      <h3>Words</h3><div className="pick">{SRC.map(([k, t]) => <button key={k} aria-pressed={cfg.src === k} onClick={() => { change({ src: k }); again(k) }}>{t}</button>)}</div>
      <div className="row"><span>Clock</span><Seg label="Clock" value={cfg.mins} options={[[0, 'None'], [1, '1 min'], [3, '3'], [5, '5']]} onPick={(mins) => { change({ mins }); again(cfg.src, mins) }} /></div>
      <div className="row"><span>Show first</span><Seg label="Show first" value={cfg.front} options={[['zh', '字'], ['en', 'English'], ['ear', 'Sound']]} onPick={(front) => change({ front })} /></div>
      <div className="row"><span>Buttons for</span><Seg label="Buttons for" value={cfg.left ? 1 : 0} options={[[1, 'Left hand'], [0, 'Right']]} onPick={(n) => change({ left: !!n })} /></div>
      <label className="row"><span>Say each word<small>As soon as it arrives</small></span><input type="checkbox" role="switch" checked={cfg.sound} onChange={(e) => change({ sound: e.target.checked })} /></label>
      <label className="row"><span>Roll on by itself<small>Word, meaning, next, without touching</small></span><input type="checkbox" role="switch" checked={cfg.roll} onChange={(e) => change({ roll: e.target.checked })} /></label>
      <p className="hint">A card that is due counts as reviewed when you’ve looked at its meaning and not tapped Missed it.</p><Button onClick={() => setTune(false)}>Carry on</Button></Sheet>
  </div>
}
function Keep({ list }: { list: string[] }) {
  const [kept, setKept] = useState(false)
  if (!list.length) return null
  return kept ? <p className="hint">{list.length} added to your cards.</p> : <Button tone="paper" icon="plus" onClick={() => { addCards(list); setKept(true) }}>{`Keep the ${list.length} new one${list.length > 1 ? 's' : ''}`}</Button>
}
function Face({ w, front, open, onTap }: { w: Word; front: FlowSet['front']; open: boolean; onTap: () => void }) {
  const eg = useMemo(() => examples(w.h).filter((s) => s.t.length > 2)[0], [w.h]), hook = [...w.h].length === 1 ? chars[w.h]?.hook : undefined
  return <div className="flow-face" role="button" tabIndex={0} aria-expanded={open} aria-label={open ? `${w.h}, ${w.p}, ${w.g}` : front === 'en' ? w.g : front === 'ear' ? 'What was that?' : w.h} onClick={onTap} onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) { e.stopPropagation(); onTap() } }}>
    <motion.div layout="position" transition={{ type: 'spring', stiffness: 300, damping: 28 }}>{open || front === 'zh' ? <span className={`hz n${Math.min(4, [...w.h].length)}`} lang="zh-CN">{w.h}</span> : front === 'en' ? <span className="flow-en">{w.g}</span> : <Icon n="sound" size={96} />}</motion.div>
    <AnimatePresence>{open && <motion.div className="flow-back" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 320, damping: 26 }}>
      <span className="py">{w.p}</span><span className="gl">{w.g}</span>{hook && <span className="hook">{hook}</span>}
      {eg && <button className="flow-eg" onClick={(e) => { e.stopPropagation(); void say(eg.a, eg.t.join('')) }} aria-label="Hear the sentence"><Ruby s={eg} bare /><small>{eg.en}</small></button>}</motion.div>}</AnimatePresence></div>
}
