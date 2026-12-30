import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cue, stop } from '../audio'
import { units, words } from '../content'
import { about, type Exercise } from '../lesson'
import { recall, SKILL, type Skill } from '../mind'
import { verdictOn } from '../praise'
import { nextQuestion, TYPES, type Past } from '../quiz'
import { addXp, get, keepScore, mark, useStore } from '../store'
import { Art, Button, Digits, Icon, Mark, Meter, Ring, Say, Seg, Sub } from '../ui'
import { Body, judged, VerdictBar, type Shown, type Verdict } from './Lesson'
import { WordSheet } from './Words'
import type { Go, QuizPlan } from '../App'

const SRC: [string, string][] = [['need', 'What I need most'], ['met', 'All I’ve met'], ['slips', 'My mistakes'], ['1', 'All of HSK 1'], ['2', 'All of HSK 2'], ['unit', 'One unit']]
export function poolFor(src: string, unit: number): string[] {
  const s = get(), met = Object.keys(s.cards).filter((h) => words[h])
  if (src === 'need') return (met.length >= 4 ? [...met].sort((a, b) => recall(s, a, Date.now()) - recall(s, b, Date.now())).slice(0, Math.max(12, Math.ceil(met.length / 3))) : units[0].words)
  if (src === 'met') return met.length >= 4 ? met : units[0].words
  if (src === 'slips') return Object.keys(s.slips)
  if (src === 'unit') return units[unit - 1].words
  return units.filter((u) => String(u.level) === src).flatMap((u) => u.words)
}
export function QuizSetup({ go, onBack }: { go: Go; onBack: () => void }) {
  const [src, setSrc] = useState('need'), [type, setType] = useState('mixed'), [n, setN] = useState(20), [unit, setUnit] = useState(1), slips = useStore((s) => Object.keys(s.slips).length), scores = useStore((s) => s.scores).slice(-14)
  const list = poolFor(src, unit), kind = TYPES.find((t) => t.id === type)!
  const start = () => go({ t: 'quizrun', plan: { name: `${src === 'unit' ? units[unit - 1].title : SRC.find(([k]) => k === src)![1]}, ${kind.name.toLowerCase()}`, pool: list, skills: kind.skills, count: n || 999, seconds: n ? undefined : 90, step: 'quiz' } })
  return <Sub title="Quiz" art="quiz" note="Get one right and the next is harder. Miss one and it comes back." onBack={onBack}>
    <h2>Ask me about</h2><div className="pick">{SRC.map(([k, t]) => <button key={k} aria-pressed={src === k} disabled={k === 'slips' && !slips} onClick={() => setSrc(k)}>{t}{k === 'slips' && slips > 0 && <small>{slips}</small>}</button>)}</div>
    {src === 'unit' && <select className="select" value={unit} onChange={(e) => setUnit(Number(e.target.value))} aria-label="Unit">{units.map((u) => <option key={u.n} value={u.n}>{u.n}. {u.title}</option>)}</select>}
    <h2>Kind of question</h2><div className="pick">{TYPES.map((t) => <button key={t.id} aria-pressed={type === t.id} onClick={() => setType(t.id)}>{t.name}</button>)}</div>
    <h2>How many</h2><Seg label="Number of questions" value={n} options={[[10, '10'], [20, '20'], [50, '50'], [0, '90 seconds']]} onPick={setN} />
    <Button onClick={start} disabled={!list.length}>Start</Button>
    {scores.length > 1 && <section className="past"><h2>Last {scores.length} scores</h2><div className="bars">{scores.map((s) => { const p = Math.round((s.right / s.total) * 100); return <span key={s.at} title={`${s.name}: ${s.right} of ${s.total}`}><motion.i initial={{ height: 0 }} animate={{ height: `${Math.max(3, p)}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} /><small>{p}</small></span> })}</div></section>}
  </Sub>
}

type Row = { ex: Exercise; ok: boolean; h?: string; skill: Skill; right?: string; picked?: string; from: number; to: number }
export function QuizRun({ plan, onExit, again }: { plan: QuizPlan; onExit: () => void; again: (p: QuizPlan) => void }) {
  const past = useRef<Past[]>([]), pick = () => {
    if (plan.fixed) return plan.fixed[past.current.length] ?? null
    const s = get(); return nextQuestion(plan.pool, past.current, s, { skills: plan.seconds ? plan.skills.filter((k) => !['build', 'dictate', 'type'].includes(k)) : plan.skills, mix: s.mix, upTo: plan.level ? (plan.level === 1 ? 15 : 25) : 0 }, Date.now(), plan.push)
  }
  const [q, setQ] = useState<Exercise | null>(pick), [n, setN] = useState(0), [v, setV] = useState<Verdict | null>(null), [line, setLine] = useState<Shown | null>(null), [rows, setRows] = useState<Row[]>([]), [run, setRun] = useState(0), [end, setEnd] = useState(false)
  const total = plan.fixed ? plan.fixed.length : plan.count, stopAt = useRef(Date.now() + (plan.seconds ?? 0) * 1000), [left, setLeft] = useState(plan.seconds ?? 0)
  const close = () => { if (end) return; stop(); setEnd(true); cue('done'); const right = rows.filter((r) => r.ok).length; keepScore(plan.name, right, rows.length); addXp(Math.max(3, Math.round(right * 1.5))); if (plan.step && rows.length >= 5) mark(plan.step) }
  const fin = useRef(close); fin.current = close
  useEffect(() => () => stop(), [])
  useEffect(() => { if (!plan.seconds || end) return; const t = setInterval(() => { const l = Math.max(0, Math.ceil((stopAt.current - Date.now()) / 1000)); setLeft(l); if (!l) fin.current() }, 250); return () => clearInterval(t) }, [end])
  const next = () => { stop(); if (rows.length >= total) return close(); setV(null); const x = pick(); if (!x) return close(); setQ(x); setN(n + 1) }
  const judge = (r: Verdict) => {
    if (!q || v) return
    const { h, skill } = about(q), back = !!h && past.current.some((p) => p.h === h && !p.ok), shown = judged(q, r, r.ok ? run + 1 : 0, n, back)
    setV(r); setLine(shown); setRun(r.ok ? run + 1 : 0); cue(r.ok ? 'right' : 'wrong')
    past.current.push({ h: h ?? '', ok: r.ok, at: past.current.length }); setRows((x) => [...x, { ex: q, ok: r.ok, h, skill, right: r.right, picked: r.picked, from: shown.from, to: shown.to }])
  }
  useEffect(() => { if (!v?.ok || !plan.seconds) return; const t = setTimeout(next, 650); return () => clearTimeout(t) }, [v])
  if (end) return <Score plan={plan} rows={rows} onExit={onExit} again={again} />
  const right = rows.filter((r) => r.ok).length
  return <div className="full lesson"><header className="lesson-top"><button onClick={onExit} aria-label="Leave quiz"><Icon n="close" size={26} /></button>
    <Meter v={plan.seconds ? left / plan.seconds : rows.length / total} label={plan.seconds ? 'Time left' : 'Progress'} /><span className="lives tally-now" aria-label={`${right} right, ${rows.length - right} wrong`}><i className="ok"><Icon n="check" size={16} />{right}</i><i className="no"><Icon n="close" size={14} />{rows.length - right}</i></span></header>
    <AnimatePresence mode="wait">{q && <motion.div key={n} className="stage-area" initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 320, damping: 28 }}><p className="by">{SKILL[about(q).skill]}</p><Body ex={q} locked={!!v} judge={judge} next={next} /></motion.div>}</AnimatePresence>
    <VerdictBar verdict={v} line={line} next={next} label={rows.length >= total ? 'See my score' : 'Continue'} /></div>
}

function Score({ plan, rows, onExit, again }: { plan: QuizPlan; rows: Row[]; onExit: () => void; again: (p: QuizPlan) => void }) {
  const right = rows.filter((r) => r.ok).length, pct = rows.length ? Math.round((right / rows.length) * 100) : 0, [word, setWord] = useState<string | null>(null)
  const by = useMemo(() => { const m = new Map<Skill, [number, number]>(); rows.forEach((r) => { const x = m.get(r.skill) ?? [0, 0]; m.set(r.skill, [x[0] + (r.ok ? 1 : 0), x[1] + 1]) }); return [...m].sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]) }, [rows])
  const missed = [...new Map(rows.filter((r) => !r.ok).map((r) => [r.h ?? r.right, r])).values()], bad = missed.map((r) => r.h!).filter(Boolean)
  return <div className="page marks"><Art name={pct >= 85 ? 'run' : pct >= 50 ? 'done' : 'oops'} className="end-art" />
    <Ring pct={pct}><h1><Digits n={pct} suffix="%" /></h1></Ring><p className="scrawl">{verdictOn(pct)}</p><p>{right} of {rows.length} right</p>
    <ul className="parts">{by.map(([k, [a, b]]) => <li key={k}><span>{SKILL[k]}</span><Meter v={a / b} /><b>{a}/{b}</b></li>)}</ul>
    {!plan.fixed && <Button icon="arrow" onClick={() => again({ ...plan, count: 10, seconds: undefined, push: (plan.push ?? 0) + 1, name: 'Harder round' })}>Ten harder ones</Button>}
    {bad.length > 0 && <Button tone="orange" icon="again" onClick={() => again({ name: 'Missed words', pool: bad, skills: plan.skills, count: Math.min(20, Math.max(5, bad.length * 2)) })}>{`Go again on the ${bad.length} I missed`}</Button>}
    <button className="later" onClick={onExit}>Done</button>
    {missed.length > 0 && <><h2>To look at again</h2><ul className="missed">{missed.map((r, i) => <li key={i}><Mark ok={false} size={30} still /><button onClick={() => r.h && setWord(r.h)}><b lang="zh-CN">{r.h ?? r.right}</b><span>{r.h ? `${words[r.h].p}, ${words[r.h].g}` : ''}</span>{r.picked && words[r.picked] && r.picked !== r.h && <small>You picked {r.picked}, {words[r.picked].g}</small>}</button>{r.h && <Say small a={words[r.h].a} label={r.h} />}</li>)}</ul></>}
    {rows.some((r) => r.ok) && <><h2>Right</h2><div className="chips center">{[...new Set(rows.filter((r) => r.ok && r.h).map((r) => r.h!))].map((h) => <button key={h} className="chip got" onClick={() => setWord(h)}><Mark ok size={18} still /><b lang="zh-CN">{h}</b></button>)}</div></>}
    <WordSheet h={word} onClose={() => setWord(null)} /></div>
}
