import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cue, play, stop } from '../audio'
import { units, type Sentence } from '../content'
import { shuffle } from '../lesson'
import { drills, phrases } from '../more'
import { addXp, get, mark, set, useStore, type Step } from '../store'
import { Art, Button, Icon, Meter, Ruby, Say, Seg, Shadow, Sub, useLeave } from '../ui'
import type { Go } from '../App'

/** Something to say out loud: from a drill (words with pinyin) or a phrase (one string). */
export type Say2 = { en: string; a: string; t?: string[]; p: string[] | string; h?: string }
const Zh = ({ x }: { x: Say2 }) => (x.t ? <Ruby s={{ t: x.t, p: x.p as string[] }} /> : <div className="phrase"><small>{x.p as string}</small><b lang="zh-CN">{x.h}</b></div>)

const SecsSeg = () => { const v = useStore((s) => s.secs); return <Seg label="Time to answer" value={v} options={[[6, '6 s'], [12, '12 s'], [0, 'No clock']]} onPick={(n) => set({ secs: n })} /> }
export function Speak({ go, onBack }: { go: Go; onBack: () => void }) {
  const reached = useStore((s) => Math.max(1, ...Object.keys(s.done).map((k) => Number(k.slice(1).split('-')[0]))))
  return <Sub title="Speak" art="run" tone="orange" note="Read the English and say it in Chinese before the ring closes. Speed comes from saying whole sentences." onBack={onBack}>
    {drills.map((d) => <button key={d.title} className="game" onClick={() => go({ t: 'speakrun', name: d.title, items: shuffle(d.lines), step: 'speak' })}><span><b>{d.title}</b><small>{d.lines.length} sentences, words up to unit {d.u}{d.u > reached + 2 ? ', ahead of you' : ''}</small></span><em className="hz" lang="zh-CN">{d.zh}</em></button>)}
    <div className="row"><span>Time to answer</span><SecsSeg /></div>
    <Button icon="again" onClick={() => go({ t: 'speakrun', name: 'Everything', items: shuffle(drills.filter((d) => d.u <= Math.max(10, reached + 1)).flatMap((d) => d.lines)).slice(0, 12), step: 'speak' })}>Twelve, all mixed</Button></Sub>
}
export function Phrases({ go, onBack }: { go: Go; onBack: () => void }) {
  return <Sub title="Survival phrases" art="street" note="Learn these whole. You don’t need to know every word yet." onBack={onBack}>
    {phrases.map((g) => <section key={g.title} className="group"><h2>{g.title} <span className="hz" lang="zh-CN">{g.zh}</span></h2><p>{g.note}</p>
      <ul className="phrases">{g.items.map((x) => <li key={x.h}><button onClick={() => void play(x.a)}><b lang="zh-CN">{x.h}</b><span>{x.p}</span><em>{x.en}</em></button><Say small a={x.a} label={x.en} /></li>)}</ul>
      <button className="pill" onClick={() => go({ t: 'speakrun', name: g.title, items: shuffle(g.items), step: 'speak' })}><Icon n="mic" size={18} /> Say them from memory</button></section>)}</Sub>
}

export function SpeakRun({ name, items, step, onExit }: { name: string; items: Say2[]; step?: Step; onExit: () => void }) {
  const [queue, setQueue] = useState(items), [i, setI] = useState(0), [open, setOpen] = useState(false), [good, setGood] = useState(0), [end, setEnd] = useState(false), x = queue[i], secs = useStore((s) => s.secs), [leave, leaving] = useLeave(i > 1 && !end, onExit, 'What you’ve said so far isn’t kept.')
  useEffect(() => () => stop(), [])
  useEffect(() => { if (open || end || !secs || leaving.props.open) return; const t = setTimeout(() => setOpen(true), secs * 1000); return () => clearTimeout(t) }, [i, open, end, secs, leaving.props.open])
  useEffect(() => { if (open && !end) void play(x.a) }, [open])
  const done = (ok: boolean) => {
    if (ok) setGood(good + 1); else if (queue.length < items.length * 2) setQueue([...queue, x])
    if (i + 1 >= queue.length && (ok || queue.length >= items.length * 2)) { cue('done'); addXp(8); if (step) mark(step); setEnd(true) } else { setI(i + 1); setOpen(false) }
  }
  if (end) return <div className="full end"><Art name="run" className="end-art" /><h1>{good} said out loud</h1><p className="scrawl">that’s how it gets quick</p><Button onClick={onExit}>Done</Button></div>
  return <div className="full lesson"><header className="lesson-top"><button onClick={leave} aria-label="Leave"><Icon n="close" size={26} /></button><Meter v={i / queue.length} label="Progress" /></header>{leaving}
    <div className="stage-area" key={i}><p className="by">{name}</p><h2 className="ask">Say it in Chinese</h2><div className="prompt en">{x.en}</div>
      <div className="mid speak">{!open ? <button className="timer" onClick={() => setOpen(true)} aria-label="Show the answer"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" />{secs > 0 && <motion.circle key={secs} cx="50" cy="50" r="44" transform="rotate(-90 50 50)" initial={{ pathLength: 1 }} animate={{ pathLength: 0 }} transition={{ duration: secs, ease: 'linear' }} />}</svg><Icon n="mic" size={44} /></button>
        : <motion.div className="reveal" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}><Zh x={x} /><Say a={x.a} label="Hear it" /></motion.div>}<Shadow key={i} a={x.a} /><p className="hint">Record while you speak, then hear the two side by side.</p></div>
      <div className="push" />{open ? <div className="pair two"><Button tone="paper" icon="close" onClick={() => done(false)}>Not yet</Button><Button icon="check" onClick={() => done(true)}>I said it</Button></div> : <Button icon={null} onClick={() => setOpen(true)}>Show me</Button>}</div></div>
}

/** English, a gap to answer in, then the Chinese twice. Runs by itself until paused. */
export function Listen({ onBack }: { onBack: () => void }) {
  const [lv, setLv] = useState<'met' | '1' | '2'>('met'), [on, setOn] = useState(false), [i, setI] = useState(0), [part, setPart] = useState(0), speed = useStore((s) => s.speed), turn = useRef(0)
  const list = useMemo(() => { const s = get(), all = units.flatMap((u) => u.sentences.map((x) => ({ ...(x as Sentence & { e: string }), u }))); const met = all.filter((x) => s.done[`u${x.u.n}-0`]); return shuffle(lv === 'met' ? (met.length ? met : all.filter((x) => x.u.n === 1)) : all.filter((x) => String(x.u.level) === lv)) }, [lv])
  const x = list[i % list.length]
  useEffect(() => {
    if (!on) return
    const me = ++turn.current, live = () => turn.current === me, wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))
    let lock: { release(): Promise<void> } | undefined
    void (navigator as unknown as { wakeLock?: { request(t: string): Promise<typeof lock> } }).wakeLock?.request('screen').then((l) => { if (live()) lock = l; else void l?.release() }, () => {})
    void (async () => { for (let k = i; live(); k++) { const s = list[k % list.length]; setI(k); setPart(0); await play(s.e); if (!live()) return; setPart(1); await wait(2600); if (!live()) return; setPart(2); await play(s.a); if (!live()) return; await wait(700); if (!live()) return; await play(s.a, 0.85); if (!live()) return; await wait(1300) } })()
    return () => { turn.current++; stop(); void lock?.release() }
  }, [on, list])
  useEffect(() => { if (!('mediaSession' in navigator)) return; navigator.mediaSession.metadata = new MediaMetadata({ title: x.t.join(''), artist: x.en, album: 'Tingdong' }); navigator.mediaSession.setActionHandler('play', () => setOn(true)); navigator.mediaSession.setActionHandler('pause', () => setOn(false)) }, [i, list])
  return <Sub title="Hands free" art="listen" note="English first. Say it in Chinese in the gap, then hear it twice." onBack={onBack}>
    <Seg label="Sentences" value={lv} options={[['met', 'Units I’ve met'], ['1', 'HSK 1'], ['2', 'HSK 2']]} onPick={(v) => { setOn(false); setI(0); setLv(v) }} />
    <div className="radio"><AnimatePresence mode="wait"><motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }}><p className="prompt en">{x.en}</p><div style={{ visibility: on && part < 2 ? 'hidden' : 'visible' }}><Ruby s={x} /></div></motion.div></AnimatePresence>
      <p className="scrawl">{!on ? 'ready when you are' : part === 1 ? 'your turn, say it!' : part === 2 ? 'listen, then repeat' : 'listen'}</p></div>
    <Button icon={on ? 'pause' : 'play'} onClick={() => setOn(!on)}>{on ? 'Pause' : 'Play'}</Button><button className="later" onClick={() => { const was = on; setOn(false); setI(i + 1); if (was) setTimeout(() => setOn(true), 60) }}>Skip this one</button>
    <div className="row"><span>Speaking speed</span><Seg label="Speed" value={speed} options={[[0.8, 'Slow'], [1, 'Normal'], [1.25, 'Fast']]} onPick={(v) => set({ speed: v })} /></div>
    <p className="hint">The screen stays awake while this plays.</p></Sub>
}
