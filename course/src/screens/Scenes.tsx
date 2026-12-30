import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cue, play, stop } from '../audio'
import { words } from '../content'
import { shuffle } from '../lesson'
import type { Line } from '../more'
import { scenes, type Reply, type Scene } from '../scenes'
import { addXp, answer, keepScore, mark, set, useStore } from '../store'
import { Art, Button, Icon, Mark, Meter, Ruby, Say, Sub, useBack, useLeave } from '../ui'
import { WordSheet } from './Words'

const pic = (id: string) => `${import.meta.env.BASE_URL}scenes/${id}.webp`
/** Somebody speaks to you, and you answer. Often more than one answer is right, as in life. */
export function Scenes({ onBack }: { onBack: () => void }) {
  const [open, setOpen] = useState<Scene | null>(null), heard = useStore((s) => s.heard), done = useStore((s) => s.done)
  if (open) return <Talk key={open.id} scene={open} onBack={() => setOpen(null)} />
  return <Sub title="Out and about" art="panda_scooter" note="Somebody talks to you. What do you say?" onBack={onBack}>
    <div className="places">{scenes.map((s, i) => <motion.button key={s.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileTap={{ scale: 0.97 }} onClick={() => setOpen(s)}><img src={pic(s.id)} alt="" loading="lazy" width="768" height="512" /><span><b>{s.en}</b><small lang="zh-CN">{s.zh}</small><small>After unit {s.unit}{done[`u${s.unit}-check`] ? '' : ', but have a go'}</small></span>{heard.includes(`t-${s.id}`) && <Mark ok size={30} still />}</motion.button>)}</div></Sub>
}
type Said = { who: 'them' | 'me'; l: Line }
function Talk({ scene, onBack }: { scene: Scene; onBack: () => void }) {
  const [n, setN] = useState(0), [said, setSaid] = useState<Said[]>([{ who: 'them', l: scene.turns[0] }]), [no, setNo] = useState<Reply[]>([]), [slips, setSlips] = useState(0), [end, setEnd] = useState(false), [en, setEn] = useState(false), [busy, setBusy] = useState(false), [word, setWord] = useState<string | null>(null), foot = useRef<HTMLDivElement>(null), alive = useRef(true)
  const turn = scene.turns[n], replies = useMemo(() => shuffle<Reply>([...turn.good, ...turn.poor]), [n])
  const [leave, leaving] = useLeave(n > 0 && !end, onBack, 'You can start this talk again whenever you like.')
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop() } }, [])
  useEffect(() => { const t = setTimeout(() => void play(turn.a), 450); return () => clearTimeout(t) }, [n])
  useEffect(() => { foot.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, [said, no])
  const last = no[no.length - 1]
  const pick = async (r: Reply) => {
    if (busy || no.includes(r)) return
    if (r.why) { cue('wrong'); setNo([...no, r]); setSlips((x) => x + 1); answer(false); return }
    cue('right'); answer(!no.length); setBusy(true); setSaid((s) => [...s, { who: 'me', l: r }]); await play(r.a); if (!alive.current) return
    setNo([]); setEn(false); setBusy(false)
    if (n + 1 < scene.turns.length) { setSaid((s) => [...s, { who: 'them', l: scene.turns[n + 1] }]); setN(n + 1) }
    else { cue('done'); const all = scene.turns.length; keepScore(scene.en, Math.max(0, all - slips), all); addXp(10); mark('story'); set((s) => ({ heard: [...new Set([...s.heard, `t-${scene.id}`])] })); setEnd(true) }
  }
  if (end) return <div className="full end"><Art name={slips ? 'panda_hello' : 'trio_photo'} className="end-art" /><h1>{slips ? 'You got through it' : 'Not one wrong word'}</h1><p className="scrawl">{scene.en}, all in Chinese</p><button className="pill" onClick={async () => { for (const s of said) { if (!alive.current) return; await play(s.l.a) } }}><Icon n="play" size={18} /> Hear the whole talk</button><Button onClick={onBack}>Somewhere else</Button></div>
  return <div className="full lesson talkto"><header className="lesson-top"><button onClick={leave} aria-label="Leave"><Icon n="close" size={26} /></button><Meter v={n / scene.turns.length} label="Progress" /></header>{leaving}
    <img className="place" src={pic(scene.id)} alt="" width="768" height="512" />
    <div className="talk">{said.slice(-3).map((s, k) => <motion.div key={said.length - Math.min(3, said.length) + k} className={`line ${s.who}`} initial={{ opacity: 0, y: 20, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 280, damping: 22 }}><Ruby s={s.l} onWord={(h) => words[h] && setWord(h)} />{s.who === 'them' && s.l === turn && (en ? <small>{turn.en}</small> : <button className="tiny" onClick={() => setEn(true)}>English</button>)}<Say small a={s.l.a} label={s.who === 'me' ? 'You said' : 'They said'} /></motion.div>)}</div>
    <AnimatePresence>{last && <motion.p className="why" role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}><Art name={no.length > 1 ? 'goose_shades' : 'panda_shy'} /><span><b>{last.en}</b> {last.why}</span></motion.p>}</AnimatePresence>
    <div className="push" /><h2 className="ask">What do you say?</h2><div className="replies">{replies.map((r) => <button key={r.t.join('')} className={`option ${no.includes(r) ? 'wrong' : ''}`} disabled={busy || no.includes(r)} onClick={() => void pick(r)}><Ruby s={r} /></button>)}</div><div ref={foot} />
    <WordSheet h={word} onClose={() => setWord(null)} /></div>
}
