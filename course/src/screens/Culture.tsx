import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { cue, play, stop } from '../audio'
import raw from '../data/culture.json'
import { shuffle } from '../lesson'
import { praise } from '../praise'
import { addXp, answer, keepScore, set, useStore } from '../store'
import { Button, Icon, Meter, Ring, Say, spring, Sub, tilt, useBack } from '../ui'
import { Options, VerdictBar } from './Lesson'
import { Text } from './Library'
import { WordSheet } from './Words'

type Item = { k: string; zh: string; p: string; en: string; note: string; a: string }
const groups = raw as { en: string; zh: string; items: Item[] }[], all = groups.flatMap((g) => g.items)
const pic = (k: string) => `${import.meta.env.BASE_URL}culture/${k}.webp`

export function Culture({ onBack }: { onBack: () => void }) {
  const [open, setOpen] = useState<number | null>(null), [game, setGame] = useState(false), [group, setGroup] = useState(0), heard = useStore((s) => s.heard), seen = all.filter((x) => heard.includes(`c-${x.k}`)).length
  if (game) return <Guess onBack={() => setGame(false)} />
  const show = (i: number) => { setOpen(i); const id = `c-${all[i].k}`; set((s) => (s.heard.includes(id) ? {} : { heard: [...s.heard, id] })) }
  return <><Sub title="Culture" art="lantern" note="A language is also what people eat, celebrate and joke about." onBack={onBack}>
    <div className="culture-top"><p>{seen ? `${seen} of ${all.length} seen` : `${all.length} pictures, each with a word and its story`}</p><Button tone="orange" icon="again" onClick={() => setGame(true)}>What’s in the picture?</Button></div>
    <div className="culture-tabs" role="group" aria-label="Topic">{groups.map((g, i) => <button key={g.en} aria-pressed={group === i} onClick={(e) => { setGroup(i); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }}>{group === i && <motion.i layoutId="topic" transition={spring} />}<span>{g.en}</span></button>)}</div>
    <h2 className="hz culture-zh" lang="zh-CN">{groups[group].zh}</h2>
    <div className="culture-grid" key={group}>{groups[group].items.map((x, i) => <motion.button key={x.k} style={tilt(i)} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04, type: 'spring', stiffness: 260, damping: 24 }} whileTap={{ scale: 0.96 }} onClick={() => show(all.indexOf(x))}>
      <motion.img layoutId={`pic-${x.k}`} src={pic(x.k)} alt="" loading="lazy" /><b lang="zh-CN">{x.zh}</b><small>{x.en}</small></motion.button>)}</div></Sub>
    <AnimatePresence>{open !== null && <Card key="card" at={open} go={show} onClose={() => setOpen(null)} />}</AnimatePresence></>
}

function Card({ at, go, onClose }: { at: number; go: (i: number) => void; onClose: () => void }) {
  const x = all[at], [word, setWord] = useState<string | null>(null)
  useBack(true, onClose)
  useEffect(() => { const t = setTimeout(() => void play(x.a), 420); return () => clearTimeout(t) }, [x.a]); useEffect(() => () => stop(), [])
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight' && at < all.length - 1) go(at + 1); if (e.key === 'ArrowLeft' && at > 0) go(at - 1) }; addEventListener('keydown', key); return () => removeEventListener('keydown', key) })
  return <motion.div className="culture-card" role="dialog" aria-modal aria-label={x.en} initial={{ backgroundColor: 'rgba(245,238,226,0)' }} animate={{ backgroundColor: 'rgba(245,238,226,1)' }} exit={{ backgroundColor: 'rgba(245,238,226,0)' }}>
    <motion.div className="culture-pic" key={x.k} drag="x" dragSnapToOrigin dragElastic={0.5} onDragEnd={(_, i) => { if (i.offset.x < -80 && at < all.length - 1) go(at + 1); if (i.offset.x > 80 && at > 0) go(at - 1) }}><motion.img layoutId={`pic-${x.k}`} src={pic(x.k)} alt={x.en} draggable={false} transition={{ type: 'spring', stiffness: 240, damping: 28 }} /></motion.div>
    <motion.div className="culture-text" key={`t${x.k}`} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.12 } }} exit={{ opacity: 0 }}><span className="py">{x.p}</span><div className="culture-name"><Text zh={x.zh} onWord={setWord} /><Say a={x.a} label={x.zh} /></div><h2>{x.en}</h2><p>{x.note}</p></motion.div>
    <div className="pair culture-nav"><button className="pill" disabled={at === 0} onClick={() => go(at - 1)}><Icon n="back" size={18} /> Before</button><button className="pill" onClick={onClose}>Close</button><button className="pill" disabled={at === all.length - 1} onClick={() => go(at + 1)}>Next <Icon n="arrow" size={18} /></button></div>
    <WordSheet h={word} onClose={() => setWord(null)} /></motion.div>
}

/** Ten pictures. The wrong answers come from the same topic, so it takes reading and not guessing. */
function Guess({ onBack }: { onBack: () => void }) {
  const set10 = useMemo(() => shuffle(all).slice(0, 10).map((x) => { const near = groups.find((g) => g.items.includes(x))!.items.filter((y) => y !== x); return { x, items: shuffle([x, ...shuffle([...near, ...shuffle(all).filter((y) => y !== x && !near.includes(y))].slice(0, Math.max(3, near.length))).slice(0, 3)]) } }), [])
  const [i, setI] = useState(0), [pick, setPick] = useState<string>(), [right, setRight] = useState(0), q = set10[i]
  useBack(true, onBack)
  if (!q) return <div className="full end"><Ring pct={(right / set10.length) * 100}><b>{right}/{set10.length}</b></Ring><h1>{right > 7 ? 'You know your way around.' : 'Now you’ve met them.'}</h1><p className="scrawl">{right} of {set10.length} named</p><Button onClick={onBack}>Back to the pictures</Button></div>
  const ok = pick === q.x.k, named = q.items.find((y) => y.k === pick), name = (y: Item) => y.en.replace(/^(The|A) /, (m) => m.toLowerCase()), next = () => { if (i === set10.length - 1) { keepScore('Culture', right, set10.length); addXp(10); cue('done') } setPick(undefined); setI(i + 1) }
  return <div className="full lesson"><header className="lesson-top"><button onClick={onBack} aria-label="Leave the game"><Icon n="back" size={26} /></button><Meter v={i / set10.length} label="Progress" /></header>
    <motion.div key={i} className="stage-area" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={spring}><img className="culture-ask" src={pic(q.x.k)} alt="" /><h2>What’s in the picture?</h2>
      <Options locked={!!pick} right={q.x.k} items={q.items.map((y) => ({ id: y.k, node: <span className="culture-opt"><b lang="zh-CN">{y.zh}</b><small>{y.p}</small></span> }))} onPick={(k) => { const good = k === q.x.k; setPick(k); answer(good); if (good) setRight(right + 1); cue(good ? 'right' : 'wrong'); void play(q.x.a) }} />
    </motion.div>
    <VerdictBar verdict={pick ? { ok, right: `${q.x.zh} ${q.x.p}, ${name(q.x)}`, note: ok ? `${q.x.zh} ${q.x.p}, ${name(q.x)}` : `You picked ${named!.zh}, ${name(named!)}` } : null} line={pick ? { say: praise(ok, { run: 0, n: i }), from: 0, to: 0 } : null} next={next} label={i === set10.length - 1 ? 'See the score' : 'Next'} /></div>
}
