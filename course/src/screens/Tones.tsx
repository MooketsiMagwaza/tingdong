import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { cue, play, stop } from '../audio'
import { allWords, units, words, type Word } from '../content'
import { canTone, shuffle, toneSpots } from '../lesson'
import { sounds } from '../more'
import { markTone } from '../pinyin'
import { praise, verdictOn } from '../praise'
import { addXp, get, keepScore, mark, set, toneAnswer, useStore } from '../store'
import { Button, Digits, Icon, Mark, Meter, Ring, Say, Shadow, Sub, useBack } from '../ui'
import { Options, ToneOptions } from './Lesson'
import type { Go } from '../App'

export type ToneMode = 'one' | 'word' | 'pair' | 'rule' | 'sound' | `s:${number}`
const SHAPE = ['', 'M6 8h36', 'M8 30L40 6', 'M6 10c8 26 24 26 36 0', 'M8 6l32 24', 'M22 18h4']
export const Shape = ({ t, w = 48 }: { t: number; w?: number }) => <svg width={w} height={w * 0.75} viewBox="0 0 48 36" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" aria-hidden><motion.path d={SHAPE[t]} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45 }} /></svg>
const FOUR = [['1st', 'High and level. Hold it like a sung note.'], ['2nd', 'Rises, like asking “huh?”'], ['3rd', 'Low and creaky. It only dips and rises when it stands alone.'], ['4th', 'Falls fast, like a firm “no!”']]
/** Where the mark goes for the plain syllables used here. */
const VOWEL: Record<string, string> = { qing: 'i', shu: 'u', guo: 'o', jie: 'e', you: 'o', mao: 'a', fei: 'e', bei: 'e', tu: 'u', yi: 'i', shi: 'i' }
export const pretty = (s: string, t: number) => { const v = VOWEL[s] ?? (s.match(/[ae]/)?.[0] ?? s.match(/o/)?.[0] ?? s.match(/[iuv](?=[^iuv]*$)/)?.[0] ?? ''); return s.replace(v, markTone(v === 'v' ? 'ü' : v, t)).replace('v', 'ü') }
const DEMO = ['ma', 'yi', 'tang', 'qing', 'shu', 'guo']

/** The clip of a word, or of a short line of the course. */
const clip = (t: string) => units.flatMap((u) => u.sentences).find((s) => s.t.join('').replace(/[，。？！、]/g, '') === t)?.a ?? words[t]?.a ?? ''
export function ToneLab({ go, onBack }: { go: Go; onBack: () => void }) {
  const [syl, setSyl] = useState('ma'), [on, setOn] = useState(0), t = useStore((s) => s.tones), said = useStore((s) => s.spoken), acc = t.map((r, i) => { const n = r.reduce((a, b) => a + b, 0); return n ? r[i] / n : null })
  const hear = (n: number) => { setOn(n); void play(`syllables/${syl}${n}`) }
  const all = async () => { for (const n of [1, 2, 3, 4]) { setOn(n); await play(`syllables/${syl}${n}`) } }
  const game = (mode: ToneMode, title: string, note: string) => <button className="game" onClick={() => go({ t: 'tonerun', mode })}><span><b>{title}</b><small>{note}</small></span><Icon n="arrow" /></button>
  return <Sub title="Tones" art="tones" note="The same sound in four tones is four different words." onBack={onBack}>
    <h2>The four tones</h2><div className="pick">{DEMO.map((s) => <button key={s} aria-pressed={s === syl} onClick={() => setSyl(s)}>{s}</button>)}</div>
    <div className="four">{FOUR.map(([n, d], i) => <motion.button key={n} className={on === i + 1 ? 'on' : ''} onClick={() => hear(i + 1)} whileTap={{ scale: 0.95 }}><Shape key={`${syl}${on === i + 1}`} t={i + 1} /><b>{pretty(syl, i + 1)}</b><small>{d}</small></motion.button>)}</div>
    <button className="pill" onClick={() => void all()}><Icon n="play" size={18} /> Hear all four</button>
    <button className="game" onClick={() => go({ t: 'page', page: 'sounds' })}><span><b>The sounds of Mandarin</b><small>What q, x, zh and ü really are, a few at a time</small></span><Icon n="arrow" /></button>
    <h2>Train your ear</h2>
    {game('one', 'One syllable', 'Recorded by a person. Which tone was it?')}{game('word', 'Inside a word', 'Name the tone of one character')}{game('pair', 'Tone pairs', 'Two syllables, two tones, one shape')}{game('rule', 'Tones that change', '你好 isn’t said the way it’s written')}{game('sound', 'Sounds you mix up', 'zh or j, sh or x, u or ü')}
    <h2>How you’re doing</h2><div className="tone-acc">{acc.map((a, i) => <div key={i}><Shape t={i + 1} w={34} /><Meter v={a ?? 0} label={`${FOUR[i][0]} tone`} /><b>{a === null ? '–' : `${Math.round(a * 100)}%`}</b></div>)}</div><p className="hint">Rounds lean towards the tones you miss.</p>
    {said.some((r) => r.some(Boolean)) && <><h2>When you say them</h2><div className="tone-acc">{said.map((r, i) => { const n = r.reduce((a, b) => a + b, 0), a = n ? r[i] / n : null; return <div key={i}><Shape t={i + 1} w={34} /><Meter v={a ?? 0} label={`${FOUR[i][0]} tone said`} /><b>{a === null ? '–' : `${Math.round(a * 100)}%`}</b></div> })}</div></>}
    <h2>Three rules that change tones</h2>
    <div className="rule"><b lang="zh-CN">你好</b><p>Two third tones in a row: the first one rises. Written nǐ hǎo, said ní hǎo.</p><Say small a={clip('你好')} label="nǐ hǎo" /></div>
    <div className="rule"><b lang="zh-CN">不</b><p>不 falls, until another falling tone follows. Then it rises: bù hǎo, but bú shì.</p><Say small a={clip('不')} label="bù" /></div>
    <div className="rule"><b lang="zh-CN">一</b><p>一 is level when you count. Before a falling tone it rises, yí gè. Before the others it falls, yì tiān.</p><Say small a={clip('一起')} label="yìqǐ" /></div>
    <h2>Say it yourself</h2><p>Record a word, then hear it next to the real thing. It never leaves this device.</p><Practice />
  </Sub>
}
function Practice() {
  const list = useMemo(() => shuffle(allWords.filter((w) => w.u <= 12 && w.t.length === 2 && canTone(w))), []), [i, setI] = useState(0), w = list[i]
  return <div className="example"><span className="hz" style={{ fontSize: 44 }} lang="zh-CN">{w.h}</span><span className="py">{w.p}</span><span>{w.g}</span><span className="contour">{w.t.map((t, k) => <Shape key={`${i}${k}`} t={t} w={40} />)}</span><Say a={w.a} label={w.h} /><Shadow key={w.h} a={w.a} /><button className="later" onClick={() => setI((i + 1) % list.length)}>Another word</button></div>
}

type Q = { ask: React.ReactNode; a: string; right: string; options?: { id: string; node: React.ReactNode }[]; real?: number; show: string; note: string }
const weakTone = () => { const t = get().tones, w = t.map((r, i) => { const n = r.reduce((a, b) => a + b, 0); return 0.25 + (n ? 1 - r[i] / n : 0.5) }); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 4; i++) { r -= w[i]; if (r <= 0) return i + 1 } return 4 }
const rand = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)]
const contour = (t: number[]) => <span className="contour">{t.map((x, k) => <Shape key={k} t={x} w={40} />)}<small>{t.map((x) => (x === 5 ? 'light' : `${x}`)).join(' + ')}</small></span>
/** 不, 一 and doubled third tones are the words whose spoken tone differs from the dictionary's. */
const spokenFirst = (w: Word) => (w.t.length === 2 && w.t[0] === 3 && w.t[1] === 3 ? 2 : w.t[0])
const ruleWords = allWords.filter((w) => w.t.length === 2 && !w.say && ((w.t[0] === 3 && w.t[1] === 3) || /^[不一]/.test(w.h)))

function make(mode: ToneMode): Q[] {
  const met = allWords.filter((w) => get().cards[w.h] && canTone(w)), pool = met.length >= 20 ? met : allWords.filter((w) => w.u <= 6 && canTone(w)), out: Q[] = [], used = new Set<string>()
  for (let guard = 0; out.length < 10 && guard < 400; guard++) {
    if (mode === 'one') { const s = rand(sounds.sets), t = weakTone(), k = `${s}${t}`; if (used.has(k)) continue; used.add(k); out.push({ ask: 'Which tone do you hear?', a: `syllables/${k}`, right: String(t), real: t, show: s, note: pretty(s, t) }) }
    else if (mode === 'word') { const t = weakTone(), w = rand(pool.filter((x) => toneSpots(x).some((i) => x.t[i] === t))); if (!w || used.has(w.h)) continue; used.add(w.h); const at = toneSpots(w).find((i) => w.t[i] === t)!, c = [...w.h][at]; out.push({ ask: <>Which tone is <b lang="zh-CN">{c}</b>?</>, a: w.a, right: String(t), real: t, show: w.h, note: `${w.p}, ${w.g}` }) }
    else if (mode === 'pair') { const w = rand(allWords.filter((x) => x.t.length === 2 && canTone(x) && !(x.t[0] === 3 && x.t[1] === 3))); if (used.has(w.h)) continue; used.add(w.h); const k = w.t.join(), alts = new Set<string>(); while (alts.size < 3) { const x = [...w.t]; const at = x[1] === 5 || Math.random() < 0.5 ? 0 : 1; x[at] = 1 + Math.floor(Math.random() * 4); if (Math.random() < 0.3 && x[1] !== 5) x[1] = 1 + Math.floor(Math.random() * 4); if (x.join() !== k && !(x[0] === 3 && x[1] === 3)) alts.add(x.join()) } out.push({ ask: 'Which shape did you hear?', a: w.a, right: k, options: shuffle([k, ...alts]).map((o) => ({ id: o, node: contour(o.split(',').map(Number)) })), show: w.h, note: `${w.p}, ${w.g}` }) }
    else if (mode === 'rule') { const w = rand(ruleWords); if (used.has(w.h)) continue; used.add(w.h); const t = spokenFirst(w); out.push({ ask: <>How is <b lang="zh-CN">{[...w.h][0]}</b> said here?</>, a: w.a, right: String(t), show: w.h, note: w.t[0] === 3 ? `Written ${w.p}. Two third tones, so the first one rises.` : `${w.p}, ${w.g}` }) }
    else if (mode.startsWith('s:')) { const l = sounds.steps[Number(mode.slice(2))].items, it = rand(l); if (used.size >= l.length) used.clear(); if (used.has(it[0])) continue; used.add(it[0]); out.push({ ask: 'Which one do you hear?', a: `syllables/${it[1]}`, right: it[0], options: shuffle([it, ...shuffle(l.filter((x) => x !== it && x[1] !== it[1])).slice(0, 3)]).map((x) => ({ id: x[0], node: <span className="py">{x[0]}</span> })), show: '', note: `${it[0]}: ${it[2]}.` }) }
    else { const g = rand(sounds.pairs), p = rand(g.pairs), k = p.join(); if (used.has(k)) continue; used.add(k); const r = rand(p); out.push({ ask: g.name, a: `syllables/${r}`, right: r, options: p.map((x) => ({ id: x, node: <span className="py">{pretty(x.slice(0, -1), Number(x.slice(-1)))}</span> })), show: '', note: `${g.name}: ${g.tip}.` }) }
  }
  return out
}
const NAME: Record<string, string> = { one: 'One syllable', word: 'Tones in words', pair: 'Tone pairs', rule: 'Changing tones', sound: 'Sounds' }

export function ToneRun({ mode, onExit, again }: { mode: ToneMode; onExit: () => void; again: () => void }) {
  const list = useMemo(() => make(mode), []), [i, setI] = useState(0), [got, setGot] = useState<string | null>(null), [marks, setMarks] = useState<boolean[]>([]), [say, setSay] = useState(''), [run, setRun] = useState(0)
  const q = list[i], over = !q
  useBack(true, onExit)
  useEffect(() => { if (q) { const t = setTimeout(() => void play(q.a), 350); return () => clearTimeout(t) } }, [i]); useEffect(() => () => stop(), [])
  useEffect(() => { if (over) { const r = marks.filter(Boolean).length; keepScore(NAME[mode] ?? 'Sounds', r, marks.length); if (mode.startsWith('s:')) set((s) => ({ heard: [...new Set([...s.heard, `s-${mode.slice(2)}`])] })); addXp(5 + r); mark('ears'); cue('done') } }, [over])
  if (over) { const r = marks.filter(Boolean).length, pct = Math.round((r / marks.length) * 100); return <div className="full end"><Ring pct={pct}><h1><Digits n={r} />/{marks.length}</h1></Ring><p className="scrawl">{verdictOn(pct)}</p><div className="dots">{marks.map((m, k) => <Mark key={k} ok={m} size={26} still />)}</div><Button icon="again" onClick={again}>Another round</Button><button className="later" onClick={onExit}>Done</button></div> }
  const pick = (id: string) => { const ok = id === q.right; setGot(id); setMarks([...marks, ok]); if (q.real) toneAnswer(q.real, Number(id)); cue(ok ? 'right' : 'wrong'); setRun(ok ? run + 1 : 0); setSay(praise(ok, { run: ok ? run + 1 : 0, n: i })); setTimeout(() => void play(q.a, 0.75), 350) }
  const ok = got === q.right
  return <div className="full lesson"><header className="lesson-top"><button onClick={onExit} aria-label="Leave"><Icon n="close" size={26} /></button><Meter v={i / list.length} label="Progress" /><span className="lives">{i + 1}/{list.length}</span></header>
    <motion.div className="stage-area" key={i} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}><h2 className="ask">{q.ask}</h2>
      <div className="prompt">{q.show && <span className={/[a-z]/.test(q.show) ? 'py big-py' : 'hz big'} lang="zh-CN">{q.show}</span>}<Say a={q.a} label="Play it again" /></div>
      {q.options ? <Options locked={!!got} right={q.right} items={q.options} onPick={pick} /> : <ToneOptions right={Number(q.right)} locked={!!got} onPick={(t) => pick(String(t))} />}</motion.div>
    {got && <motion.footer className={`verdict ${ok ? 'ok' : 'no'}`} initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} role="status"><div className="verdict-top"><Mark ok={ok} /><h2>{say}</h2></div><p>{q.note}</p><Button onClick={() => { setGot(null); setI(i + 1) }}>Continue</Button></motion.footer>}</div>
}
