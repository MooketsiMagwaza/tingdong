import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { cue, play, stop } from '../audio'
import { stories, words, type Story } from '../content'
import { shuffle } from '../lesson'
import { praise } from '../praise'
import { addXp, answer, keepScore, mark, set, useStore } from '../store'
import { Art, Button, Icon, Mark, Meter, Ruby, Say, Sub, useBack } from '../ui'
import { Options } from './Lesson'
import { WordSheet } from './Words'

const NAMES: Record<string, string> = { lin: 'Lin', bo: 'Bo', mei: 'Mei', tao: 'Tao', an: 'An', kai: 'Kai' }
export function Stories({ open: first, onBack }: { open?: string; onBack: () => void }) {
  const [open, setOpen] = useState<Story | null>(() => stories.find((s) => s.id === first) ?? null), heard = useStore((s) => s.heard), done = useStore((s) => s.done)
  if (open) return <Reader story={open} onBack={() => (first ? onBack() : setOpen(null))} />
  return <Sub title="Stories" art="story" note="Listen first, then read. Tap any word you don’t know." onBack={onBack}>
    <div className="story-list">{stories.map((s, i) => { const who = [...new Set(s.lines.flatMap((l) => ('who' in l ? [l.who] : [])))]; return <motion.button key={s.id} className="story" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileTap={{ scale: 0.98 }} onClick={() => setOpen(s)}>
      <span className="heads">{who.slice(0, 3).map((w) => <Art key={w} name={w} />)}</span><span><b className="hz" lang="zh-CN">{s.zh}</b><small>{s.en}</small><small>After unit {s.unit}{done[`u${s.unit}-check`] ? '' : done[`u${s.unit}-0`] ? ', you’re nearly there' : ''}</small></span>{heard.includes(s.id) && <Mark ok size={30} still />}</motion.button> })}</div></Sub>
}
function Reader({ story, onBack }: { story: Story; onBack: () => void }) {
  const [n, setN] = useState(1), [en, setEn] = useState<Record<number, boolean>>({}), [picks, setPicks] = useState<Record<number, string>>({}), [word, setWord] = useState<string | null>(null), [end, setEnd] = useState(false), [seen, setSeen] = useState<Record<number, boolean>>({}), foot = useRef<HTMLDivElement>(null)
  const opts = useRef(story.lines.map((l) => ('q' in l ? shuffle(l.o) : []))).current, last = story.lines[n - 1], ask = 'q' in last
  useEffect(() => { const l = story.lines[n - 1]; const t = setTimeout(() => { if ('a' in l) void play(l.a); foot.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }) }, 220); return () => clearTimeout(t) }, [n])
  useBack(true, onBack)
  useEffect(() => () => stop(), [])
  const sides = [...new Set(story.lines.flatMap((l) => ('who' in l ? [l.who] : [])))], qs = story.lines.filter((l) => 'q' in l).length, right = story.lines.filter((l, i) => 'q' in l && picks[i] === l.o[0]).length
  const next = () => { if (n < story.lines.length) return setN(n + 1); cue('done'); keepScore(story.en, right, qs); addXp(10); mark('story'); set((s) => ({ heard: [...new Set([...s.heard, story.id])] })); setEnd(true) }
  const all = async () => { for (const l of story.lines) if ('a' in l) await play(l.a) }
  if (end) return <div className="full end"><Art name="story" className="end-art" /><h1>{story.en}</h1><p className="scrawl">{right} of {qs} understood</p><button className="pill" onClick={() => void all()}><Icon n="play" size={18} /> Hear it all in one go</button><Button onClick={onBack}>Back to the stories</Button></div>
  return <div className="full lesson"><header className="lesson-top"><button onClick={onBack} aria-label="Leave story"><Icon n="back" size={26} /></button><Meter v={n / story.lines.length} label="Progress" /></header>
    <h1 className="hz story-title" lang="zh-CN">{story.zh}</h1>
    <div className="talk">{story.lines.slice(0, n).map((l, i) => 'q' in l ? <motion.div key={i} className="talk-q" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}><h2>{l.q}</h2><Options locked={!!picks[i]} right={l.o[0]} items={opts[i].map((o) => ({ id: o, node: o }))} onPick={(o) => { const ok = o === l.o[0]; setPicks({ ...picks, [i]: o }); answer(ok); cue(ok ? 'right' : 'wrong') }} />{picks[i] && <p className="talk-a"><Mark ok={picks[i] === l.o[0]} size={34} /> {praise(picks[i] === l.o[0], { run: 0, n: i })}{picks[i] !== l.o[0] && ` It was: ${l.o[0]}.`}</p>}</motion.div>
      : <motion.div key={i} className={`bubble ${sides.indexOf(l.who) % 2 ? 'r' : ''}`} initial={{ opacity: 0, y: 20, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 280, damping: 22 }}><Art name={l.who} alt={NAMES[l.who]} /><div>{seen[i] || i < n - 1 ? <Ruby s={l} onWord={(h) => words[h] && setWord(h)} /> : <button className="unread" onClick={() => setSeen({ ...seen, [i]: true })}><i /><i /><i /><span>Listen, then tap to read</span></button>}{!(seen[i] || i < n - 1) ? null : en[i] ? <p>{l.en}</p> : <button className="tiny" onClick={() => setEn({ ...en, [i]: true })}>English</button>}</div><Say small a={l.a} label={`${NAMES[l.who]} says`} /></motion.div>)}<div ref={foot} style={{ height: 8 }} /></div>
    <div className="push" /><div className="stick"><Button disabled={ask && !picks[n - 1]} onClick={next}>{n < story.lines.length ? 'Next' : 'Finish'}</Button></div>
    <WordSheet h={word} onClose={() => setWord(null)} /></div>
}
