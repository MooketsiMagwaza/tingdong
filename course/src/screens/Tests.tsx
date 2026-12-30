import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { stop } from '../audio'
import { exams, units, type Exam, type Question } from '../content'
import { shuffle } from '../lesson'
import { addXp, set, useStore } from '../store'
import { Art, Button, Digits, Icon, Mark, Ring, Say, Sheet, Sub, useBack } from '../ui'
import { MIXED } from '../quiz'
import { verdictOn } from '../praise'
import { clock } from '../videos'
import { Options } from './Lesson'
import { Strokes } from './Strokes'
import type { Go } from '../App'

const flat = (e: Exam) => e.sections.flatMap((s, si) => s.qs.map((q) => ({ q, s, si })))
export function Tests({ go, onBack }: { go: Go; onBack: () => void }) {
  const results = useStore((s) => s.results)
  return <Sub title="Exams" art="exam" note="Marked at the end. HSK 2 has ten characters to write." onBack={onBack}>
    {exams.map((e) => { const mine = results.filter((r) => r.level === e.level), best = Math.max(0, ...mine.map((r) => Math.round((r.right / r.total) * 100))), total = flat(e).length, listen = flat(e).filter((x) => x.q.lines).length, write = flat(e).filter((x) => x.q.write).length
      return <section key={e.level} className={`exam-card ${e.level === 1 ? 'orange' : 'amber'}`}><div><h2>HSK {e.level}</h2><p>{listen} listening, {total - listen - write} reading{write ? `, ${write} writing` : ''}.<br />{e.minutes} minutes, {e.pass_}% to pass.</p>{mine.length > 0 && <p className="scrawl">best so far {best}%</p>}</div><Art name="exam" className="exam-art" />
        <Button tone="paper" onClick={() => go({ t: 'exam', level: e.level, relaxed: false })}>Start the exam</Button><button className="later" onClick={() => go({ t: 'exam', level: e.level, relaxed: true })}>Practise without the clock</button><button className="later" onClick={() => go({ t: 'quizrun', plan: { name: `Fresh HSK ${e.level} mock`, pool: units.filter((u) => u.level === e.level).flatMap((u) => u.words), skills: MIXED.filter((k) => !['type', 'build', 'dictate'].includes(k)), count: 40, level: e.level, step: 'quiz' } })}>40 fresh questions</button></section> })}
    <p className="hint">Our own questions, on the 2026 word lists (HSK 3.0). HSK 2 has the new shape: 25 listening, 25 reading, 10 writing. They're practice, not official papers. If you hold an older HSK certificate, its levels were different.</p></Sub>
}

export function ExamRun({ level, relaxed, onExit }: { level: 1 | 2; relaxed: boolean; onExit: () => void }) {
  const exam = exams[level - 1], items = useMemo(() => flat(exam).map((x) => ({ ...x, o: shuffle(x.q.o) })), [exam])
  const [i, setI] = useState(0), [picks, setPicks] = useState<Record<number, string>>({}), [over, setOver] = useState(false), [quit, setQuit] = useState(false), [hand, setHand] = useState(false), blank = items.findIndex((_, k) => !picks[k]), empty = items.filter((_, k) => !picks[k]).length
  const endAt = useRef(Date.now() + exam.minutes * 60_000), [left, setLeft] = useState(exam.minutes * 60)
  const finish = () => { if (over) return; stop(); setOver(true); const right = items.filter((x, k) => picks[k] === x.q.o[0]).length; set((s) => ({ results: [...s.results, { level, date: Date.now(), right, total: items.length }] })); addXp(right) }
  const fin = useRef(finish); fin.current = finish
  useEffect(() => { if (relaxed || over) return; const t = setInterval(() => { const l = Math.max(0, Math.round((endAt.current - Date.now()) / 1000)); setLeft(l); if (!l) fin.current() }, 500); return () => clearInterval(t) }, [over, relaxed])
  useEffect(() => () => stop(), [])
  useBack(!over, () => setQuit(true))
  if (over) return <Marks exam={exam} items={items} picks={picks} onExit={onExit} />
  const { q, s, si } = items[i], picked = picks[i], show = relaxed && !!picked
  const go = (n: number) => { stop(); setI(n) }
  return <div className="full lesson exam-run">
    <header className="lesson-top"><button onClick={() => setQuit(true)} aria-label="Leave exam"><Icon n="close" size={26} /></button><div className="meter"><motion.i animate={{ width: `${((i + 1) / items.length) * 100}%` }} /></div><span className="lives">{relaxed ? `${i + 1}/${items.length}` : clock(left)}</span></header>
    <div className="stage-area" key={i}><p className="by">{s.title}, question {i + 1}</p>{items.findIndex((x) => x.si === si) === i && <p className="scrawl">{s.how}</p>}
      <div className="prompt left">{q.lines ? <div className="listen"><Say a={q.lines.map((l) => l.a)} label="Play the recording" /></div> : <p className="passage" lang="zh-CN">{q.text}</p>}{show && q.lines && <Script q={q} />}</div>
      <h2 className="ask" lang={/[\u4e00-\u9fff]/.test(q.q) ? 'zh-CN' : undefined}>{q.q}</h2>
      {q.write ? <Write key={i} q={q} done={picked} onDone={(ok) => setPicks((p) => ({ ...p, [i]: ok ? q.o[0] : 'Not right' }))} /> : <Options key={i} items={items[i].o.map((o) => ({ id: o, node: <span lang={/[\u4e00-\u9fff]/.test(o) ? 'zh-CN' : undefined}>{o}</span> }))} picked={picked} right={relaxed ? q.o[0] : undefined} locked={show} onPick={(o) => setPicks({ ...picks, [i]: o })} />}
      <div className="push" /><div className="pair">{i > 0 && <button className="pill" onClick={() => go(i - 1)}><Icon n="back" size={18} /> Back</button>}
        {i + 1 < items.length ? <Button onClick={() => go(i + 1)}>{picked ? 'Next' : 'Skip'}</Button> : <Button icon="check" onClick={() => (empty ? setHand(true) : finish())}>Hand it in</Button>}</div></div>
    <Sheet open={hand} onClose={() => setHand(false)} label="Hand it in"><div className="stack"><h2>{empty} without an answer</h2><p>A guess costs nothing. Go back to the first one, or hand it in as it is.</p><Button onClick={() => { setHand(false); go(blank) }}>Go to question {blank + 1}</Button><button className="later" onClick={() => { setHand(false); finish() }}>Hand it in anyway</button></div></Sheet>
    <Sheet open={quit} onClose={() => setQuit(false)} label="Leave the exam"><div className="stack"><h2>Leave the exam?</h2><p>Your answers won't be marked.</p><Button onClick={() => setQuit(false)}>Keep going</Button><button className="later" onClick={onExit}>Leave</button></div></Sheet>
  </div>
}
/** The character is drawn once, without an outline. More than three slips and it isn't counted. */
function Write({ q, done, onDone }: { q: Question; done?: string; onDone: (ok: boolean) => void }) {
  return <div className="mid">{done ? <p className="scrawl">written down</p> : <><Strokes c={q.o[0]} mode="recall" size={250} onDone={(m) => onDone(m <= 3)} /><button className="later" onClick={() => onDone(false)}>I can’t remember it</button></>}</div>
}
const Script = ({ q }: { q: Question }) => <div className="script" lang="zh-CN">{q.lines!.map((l, k) => <p key={k}>{q.lines!.length > 1 && <b>{l.who}：</b>}{l.zh}</p>)}</div>

function Marks({ exam, items, picks, onExit }: { exam: Exam; items: { q: Question; si: number }[]; picks: Record<number, string>; onExit: () => void }) {
  const ok = (k: number) => picks[k] === items[k].q.o[0], right = items.filter((_, k) => ok(k)).length, pct = Math.round((right / items.length) * 100), pass = pct >= exam.pass_
  const [all, setAll] = useState(false)
  return <div className="page marks"><Art name={pass ? 'done' : 'rest'} className="end-art" /><Ring pct={pct}><h1><Digits n={pct} suffix="%" /></h1></Ring><p className="scrawl">{pass ? `a pass at HSK ${exam.level}!` : `${exam.pass_}% is a pass, keep at it`}</p><p>{verdictOn(pct)}</p>
    <ul className="parts">{exam.sections.map((s, si) => { const ks = items.map((x, k) => (x.si === si ? k : -1)).filter((k) => k >= 0), n = ks.filter(ok).length; return <li key={si}><span>{s.title}</span><div className="meter"><i style={{ width: `${(n / ks.length) * 100}%` }} /></div><b>{n}/{ks.length}</b></li> })}</ul>
    <Button onClick={onExit}>Done</Button><h2>{all ? 'Every question' : 'To look at again'}</h2><button className="pill" onClick={() => setAll(!all)}>{all ? 'Show mistakes only' : 'Show all'}</button>
    <ul className="review">{items.map(({ q }, k) => (all || !ok(k)) && <li key={k}><small><Mark ok={ok(k)} size={26} still /></small><div>{q.lines ? <><Script q={q} /><Say small a={q.lines.map((l) => l.a)} label="Recording" /></> : <p lang="zh-CN">{q.text}</p>}<p className="qq">{q.q}</p><p className="yes"><Icon n="check" size={16} /> {q.o[0]}</p>{!ok(k) && <p className="nope"><Icon n="close" size={16} /> {picks[k] ?? 'No answer'}</p>}</div></li>)}</ul></div>
}
