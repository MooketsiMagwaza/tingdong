import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cue, play, stop } from '../audio'
import { nodeIndex, nodes, units, words, type PathNode } from '../content'
import { makeLesson, about, makeSkipTest, reshuffled, sentenceOk, shuffle, spoken, type Exercise } from '../lesson'
import { mark, answer, finish, hearts, loseHeart, nextHeartMin, set, streak, toneAnswer, useStore, addXp, addKnown } from '../store'
import { samePinyin } from '../pinyin'
import { praise } from '../praise'
import { recall } from '../mind'
import { get } from '../store'
import { canHear, SayIt } from '../ear'
import { Art, Button, Digits, Icon, Mark, Ruby, Say, Shadow, ToneMarks, Tune, spring } from '../ui'
import { Point } from './Grammar'

type Props = { node?: PathNode; skip?: number; onExit: () => void; toCards: () => void }
export type Verdict = { ok: boolean; right?: string; note?: string; picked?: string; /** Looked at the pinyin first, so the answer counts for less. */ help?: boolean }
/** Lessons left halfway, so opening one again goes on where it stopped. */
const kept = new Map<string, { queue: Exercise[]; i: number; misses: number }>()

export function Lesson({ node, skip, onExit, toCards }: Props) {
  const [queue, setQueue] = useState<Exercise[]>(() => (node ? kept.get(node.id)?.queue ?? makeLesson(node) : makeSkipTest(skip!)))
  const back = useRef(node && kept.get(node.id)).current
  const [i, setI] = useState(back?.i ?? 0), [verdict, setVerdict] = useState<Verdict | null>(null), [line, setLine] = useState<Shown | null>(null), [misses, setMisses] = useState(back?.misses ?? 0), [combo, setCombo] = useState(0), [end, setEnd] = useState(false)
  /** How many times each repeated question has come round. After two it is left to the mistakes list and the cards. */
  const again = useRef(new Map<Exercise, number>())
  const life = useStore((s) => hearts(s))
  const wait = useStore((s) => nextHeartMin(s))
  const ex = queue[i]
  useEffect(() => () => stop(), [])
  const lives = useStore((s) => s.lives)
  const outOfHearts = lives && !!node && life === 0 && !verdict && !end

  const judge = (v: Verdict) => {
    setVerdict(v); setLine(judged(ex, v, v.ok ? combo + 1 : 0, i, again.current.has(ex))); cue(v.ok ? 'right' : 'wrong')
    if (v.ok) setCombo((c) => c + 1)
    else {
      setCombo(0)
      const tries = again.current.get(ex) ?? 0
      if (!tries) setMisses((m) => m + 1)
      if (node) { loseHeart(); if (tries < 2) { const copy = reshuffled(ex); again.current.set(copy, tries + 1); setQueue((q) => [...q, copy]) } }
    }
  }
  // Kept from the first answer on. An answered question isn't asked again.
  useEffect(() => { if (node && !end && (i || verdict)) kept.set(node.id, { queue, i: Math.min(queue.length - 1, i + (verdict ? 1 : 0)), misses }) }, [i, queue, verdict])
  const next = () => {
    stop(); setVerdict(null)
    if (i + 1 < queue.length) return setI(i + 1)
    setEnd(true); cue('done')
    if (node) kept.delete(node.id)
    if (node) { finish(node.id, node.words, xp); mark('lesson') }
    else if (misses <= 2) { set({ skipTo: nodeIndex[`u${skip}-0`] }); addKnown(units.slice(0, skip! - 1).flatMap((u) => u.words)); addXp(xp) }
  }
  const xp = Math.max(10, 20 - misses * 2)

  if (outOfHearts) return (
    <div className="full end"><Art name="rest" className="end-art" alt="A black cat asleep on a book" /><h1>Out of hearts</h1>
      <p>A new one arrives in {wait} minutes. Reviewing ten flashcards earns one back now.</p>
      <Button onClick={toCards}>Review flashcards</Button><button className="later" onClick={onExit}>Leave the lesson</button></div>)
  if (end) return <End node={node} skip={skip} misses={misses} xp={xp} onExit={onExit} />
  return (
    <div className="full lesson">
      <header className="lesson-top">
        <button onClick={onExit} aria-label="Leave lesson"><Icon n="close" size={26} /></button>
        <div className="meter" role="progressbar" aria-valuenow={i} aria-valuemax={queue.length} aria-label="Lesson progress"><motion.i animate={{ width: `${(i / queue.length) * 100}%` }} transition={spring} /></div>
        <Tune />{node && lives && <span className="lives" aria-label={`${life} hearts`}><Icon n="heart" fill size={22} /> {life}</span>}
      </header>
      <AnimatePresence mode="wait">
        <motion.div key={i} className="stage-area" initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 320, damping: 28 }}>
          {!!back && i === back.i && <p className="scrawl retry">Carrying on where you left</p>}{again.current.has(ex) && <p className="scrawl retry">Let's try this one again</p>}
          <Body ex={ex} locked={!!verdict} judge={judge} next={next} />
        </motion.div>
      </AnimatePresence>
      <VerdictBar verdict={verdict} line={line} next={next} />
    </div>
  )
}
export type Shown = { say: string; h?: string; from: number; to: number }
/** Records an answer and works out what to say about it. */
export function judged(ex: Exercise, v: Verdict, run: number, n: number, back = false): Shown {
  const { h, skill } = about(ex), s = get(), from = h ? recall(s, h, Date.now()) : 0, slip = h ? s.slips[h] : undefined
  const pair = h ? Object.keys(s.mix).find((k) => k.startsWith(`${h}>`)) : undefined
  answer(v.ok, h, skill, v.picked, v.help ? 0.4 : 1)
  const seen = ex.kind === 'choose' && pair && ex.options.some((o) => o.h === pair.split('>')[1])
  return { h, from, to: h ? recall(get(), h, Date.now()) : 0, say: praise(v.ok, { run, n, back, hard: skill === 'type' || skill === 'dictate', fixed: v.ok && slip && !get().slips[h!] ? h : undefined, apart: v.ok && seen ? [h!, pair.split('>')[1]] : undefined }) }
}
/** Now and then one of the three looks over the edge. Every time would wear off. */
function Peek({ ok, say }: { ok: boolean; say: string }) {
  const n = [...say].reduce((a, c) => a + c.charCodeAt(0), 0); if (n % 3) return null
  const list = ok ? ['cat_yes', 'panda_cheer', 'goose_hello'] : ['cat_hm', 'panda_shy', 'goose_shades']
  return <motion.span className="peek" aria-hidden initial={{ y: 60 }} animate={{ y: 0 }} transition={{ delay: 0.25, type: 'spring', stiffness: 300, damping: 14 }}><Art name={list[(n / 3) % 3]} /></motion.span>
}
export function VerdictBar({ verdict, line, next, label = 'Continue' }: { verdict: Verdict | null; line: Shown | null; next: () => void; label?: string }) {
  useEffect(() => { if (!verdict) return; const key = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); next() } }; const t = setTimeout(() => addEventListener('keydown', key), 150); return () => { clearTimeout(t); removeEventListener('keydown', key) } })
  return <AnimatePresence>{verdict && <motion.footer className={`verdict ${verdict.ok ? 'ok' : 'no'}`} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} role="status">
    <Peek ok={verdict.ok} say={line?.say ?? ''} /><div className="verdict-top"><Mark ok={verdict.ok} /><h2 lang={/[\u4e00-\u9fff]/.test(line?.say ?? '') ? 'zh-CN' : undefined}>{line?.say}</h2></div>
    {!verdict.ok && verdict.right && <p>Answer: <b>{verdict.right}</b></p>}{!verdict.ok && verdict.picked && words[verdict.picked] && !verdict.right?.startsWith(`${verdict.picked} `) && <p>You picked <b lang="zh-CN">{verdict.picked}</b> {words[verdict.picked].p}, {words[verdict.picked].g}</p>}{verdict.note && <p>{verdict.note}</p>}
    {line?.h && <p className="moved"><b lang="zh-CN">{line.h}</b><span className="track"><motion.i className="was" style={{ left: `${line.from * 100}%` }} /><motion.i initial={{ left: `${line.from * 100}%` }} animate={{ left: `${line.to * 100}%` }} transition={{ delay: 0.35, type: 'spring', stiffness: 120, damping: 14 }} /></span><small>{Math.round(line.to * 100)}% sure</small></p>}
    <Button onClick={next}>{label}</Button></motion.footer>}</AnimatePresence>
}
function End({ node, skip, misses, xp, onExit }: { node?: PathNode; skip?: number; misses: number; xp: number; onExit: () => void }) {
  const days = useStore((s) => streak(s)), pass = !!node || misses <= 2
  return (
    <div className="full end">
      <motion.div initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 11 }}><Art name={!pass ? 'panda_nap' : misses === 0 ? 'trio_finish' : ['done', 'cat_yes', 'panda_cheer', 'goose_run'][misses % 4]} className="end-art" /></motion.div>
      <h1>{!pass ? 'Not this time' : node ? (misses === 0 ? 'Not one mistake' : 'Lesson finished') : `Unit ${skip} is open`}</h1>
      <p className="scrawl">{pass ? '加油！ keep it up' : `${12 - misses} of 12 right, you need 10`}</p>
      {pass && <dl className="tally"><div><dt>Points</dt><dd><Digits n={xp} /></dd></div><div><dt>Mistakes</dt><dd>{misses}</dd></div><div><dt>Streak</dt><dd>{days} {days === 1 ? 'day' : 'days'}</dd></div></dl>}
      {node?.kind === 'lesson' && <p>{node.words.length} words joined your flashcards.</p>}
      <Button onClick={onExit}>{node && nodes[nodeIndex[node.id] + 1] ? 'Back to the path' : 'Done'}</Button>
    </div>
  )
}

export type BodyProps = { ex: Exercise; locked: boolean; judge: (v: Verdict) => void; next: () => void }
export function Body(p: BodyProps) {
  const { ex, judge, locked, next } = p
  switch (ex.kind) {
    case 'meet': return <Meet {...p} ex={ex} />
    case 'point': return <><h2 className="ask">{ex.point.title}</h2><p className="by">{ex.point.name}</p><Point g={ex.point} /><div className="push" /><Button onClick={next}>Let me try</Button></>
    case 'say': return <Aloud {...p} ex={ex} />
    case 'choose': {
      if (ex.ask === 'meaning') return <Meaning {...p} ex={ex} />
      const { word, ask } = ex
      return <>
        <h2 className="ask">{ask === 'hanzi' ? 'Which one means…' : 'What do you hear?'}</h2>
        {ask === 'hanzi' && <div className="prompt en">{word.g}</div>}
        {ask === 'listen' && <><Auto a={word.a} /><div className="prompt"><Say a={word.a} label="Play the word" /></div></>}
        <Options locked={locked} right={word.h} items={ex.options.map((o) => ({ id: o.h, node: <><b lang="zh-CN">{o.h}</b>{locked && <small>{o.p}</small>}</> }))}
          onPick={(id) => { if (ask === 'hanzi') void play(word.a); judge({ ok: id === word.h, picked: id, right: `${word.h} ${word.p}, ${word.g}`, note: ask === 'listen' && id === word.h ? `${word.p}: ${word.g}` : undefined }) }} />
      </>
    }
    case 'tone': {
      const real = ex.word.t[ex.at], chars = [...ex.word.h]
      return <>
        <h2 className="ask">{ex.word.t.length > 1 ? <>Which tone is <b lang="zh-CN">{chars[ex.at]}</b>?</> : 'Which tone do you hear?'}</h2>
        <Auto a={ex.word.a} /><div className="prompt"><span className="hz big" lang="zh-CN">{ex.word.h}</span><Say a={ex.word.a} label="Play the word" /></div>
        <ToneOptions locked={locked} right={real} onPick={(t) => { toneAnswer(real, t); judge({ ok: t === real, right: `${ex.word.p}, tone ${real}` }) }} />
      </>
    }
    case 'match': return <Match ex={ex} next={next} />
    case 'build': return <Build ex={ex} locked={locked} judge={judge} />
    case 'gap': return <>
      <h2 className="ask">Fill the gap</h2><div className="prompt left"><Ruby s={ex.sentence} gap={locked ? undefined : ex.at} /><p>{ex.sentence.en}</p></div>
      <Options locked={locked} right={ex.sentence.t[ex.at]} items={ex.options.map((o) => ({ id: o, node: <><b lang="zh-CN">{o}</b>{locked && <small>{words[o].p}</small>}</> }))} onPick={(id) => { void play(ex.sentence.a); judge({ ok: id === ex.sentence.t[ex.at], picked: id, right: ex.sentence.t.join('') }) }} />
    </>
    case 'pinyin': return <>
      <h2 className="ask">How is this said?</h2><div className="prompt"><span className="hz big" lang="zh-CN">{ex.word.h}</span><p>{ex.word.g}</p></div>
      <Options locked={locked} right={ex.word.p} items={ex.options.map((o) => ({ id: o, node: <span className="py">{o}</span> }))} onPick={(id) => { void play(ex.word.a); judge({ ok: id === ex.word.p, right: `${ex.word.h} ${ex.word.p}` }) }} />
    </>
    case 'read': return <>
      <h2 className="ask">What does it say?</h2><div className="prompt left"><Ruby s={ex.sentence} bare={!locked} /></div>
      <Options locked={locked} right={ex.sentence.en} items={ex.options.map((o) => ({ id: o, node: o }))} onPick={(id) => { void play(ex.sentence.a); judge({ ok: id === ex.sentence.en, right: ex.sentence.en }) }} />
    </>
    case 'type': return <Typed ex={ex} locked={locked} judge={judge} />
    case 'dictate': return <Build ex={ex} locked={locked} judge={judge} />
    case 'hear': return <>
      <h2 className="ask">Listen. What was said?</h2><Auto a={ex.sentence.a} /><div className="prompt"><Say a={ex.sentence.a} label="Play the sentence" />{locked && <Ruby s={ex.sentence} />}</div>
      <Options locked={locked} right={ex.sentence.en} items={ex.options.map((o) => ({ id: o, node: o }))} onPick={(id) => judge({ ok: id === ex.sentence.en, right: ex.sentence.en })} />
    </>
  }
}

function Auto({ a }: { a: string }) { useEffect(() => { const t = setTimeout(() => void play(a), 280); return () => clearTimeout(t) }, [a]); return null }

/** Reading comes first here: the word is heard once an answer is in, and its pinyin leaves after two right answers. */
function Meaning({ ex, locked, judge }: BodyProps & { ex: Extract<Exercise, { kind: 'choose' }> }) {
  const { word } = ex, on = useStore((s) => s.pinyin), bare = useStore((s) => s.fade && (s.know[word.h]?.ok ?? 0) >= 2), [help, setHelp] = useState(false), start = useRef(bare).current
  return <><h2 className="ask">What does this mean?</h2>
    <div className="prompt"><span className="hz big" lang="zh-CN">{word.h}</span>{on && (!start || help || locked) ? <span className="py">{word.p}</span> : <button className="tiny" onClick={() => { setHelp(true); void play(word.a) }}>Show how it’s said</button>}{(locked || help) && <Say a={word.a} label="Play the word" />}</div>
    <Options locked={locked} right={word.h} items={ex.options.map((o) => ({ id: o.h, node: o.g }))} onPick={(id) => { void play(word.a); judge({ ok: id === word.h, picked: id, help, right: `${word.h} ${word.p}, ${word.g}` }) }} /></>
}

/** English to spoken Chinese, judged by the learner after hearing it. */
function Aloud({ ex, locked, judge }: BodyProps & { ex: Extract<Exercise, { kind: 'say' }> }) {
  const [open, setOpen] = useState(false), x = ex.sentence
  useEffect(() => { if (open) void play(x.a) }, [open])
  return <><h2 className="ask">Say it out loud</h2><div className="prompt en">{x.en}</div>
    {open ? <div className="example"><Ruby s={x} /><Say a={x.a} label="Hear it" /></div> : <p className="hint center">Say the whole sentence, then check yourself.</p>}<Shadow a={x.a} />
    <div className="push" />{!locked && (open ? <div className="pair two"><Button tone="paper" icon="close" onClick={() => judge({ ok: false, right: x.t.join('') })}>Not yet</Button><Button icon="check" onClick={() => judge({ ok: true })}>I said it</Button></div> : <Button icon={null} onClick={() => setOpen(true)}>Show me</Button>)}</>
}

function Meet({ ex, next }: BodyProps & { ex: Extract<Exercise, { kind: 'meet' }> }) {
  const w = ex.word, line = units[w.u - 1].sentences.find((s) => s.t.includes(w.h))
  return <><h2 className="ask">New word</h2><Auto a={w.a} />
    <div className={`meet ${['orange', 'pink', 'sage', 'amber'][w.h.charCodeAt(0) % 4]}`}><span className="hz big" lang="zh-CN">{w.h}</span><span className="py">{w.p}</span><span className="gl">{w.g}</span></div>
    <Say a={w.a} label={w.h} />{w.say ? <p className="hint">Heard in a phrase: {w.say}</p> : <ToneMarks w={w} />}
    {line && <div className="example"><Ruby s={line} /><p>{line.en}</p><Say small a={line.a} label="Example sentence" /></div>}
    {canHear(w) ? <SayIt w={w} /> : <Shadow a={w.a} />}<div className="push" /><Button onClick={next}>Got it</Button></>
}

export function Options({ items, right, locked, onPick, picked: held }: { items: { id: string; node: React.ReactNode }[]; right?: string; locked: boolean; onPick: (id: string) => void; picked?: string }) {
  const [own, setOwn] = useState<string>(), picked = held ?? own
  useEffect(() => {
    const key = (e: KeyboardEvent) => { const n = Number(e.key); if (!locked && n >= 1 && n <= items.length && !(e.target instanceof HTMLTextAreaElement)) { setOwn(items[n - 1].id); onPick(items[n - 1].id) } }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  })
  return <div className="options">{items.map((o) => {
    const show = locked && right !== undefined
    return <motion.button key={o.id} disabled={locked} aria-pressed={picked === o.id} className={`option ${picked === o.id ? 'picked' : ''} ${show && o.id === right ? 'right' : ''} ${show && picked === o.id && o.id !== right ? 'wrong' : ''}`}
      whileTap={{ scale: 0.97 }} animate={show && picked === o.id && o.id !== right ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }} transition={{ duration: 0.35 }} onClick={() => { setOwn(o.id); onPick(o.id) }}>{o.node}</motion.button>
  })}</div>
}

export function ToneOptions({ right, locked, onPick }: { right: number; locked: boolean; onPick: (t: number) => void }) {
  const d = ['M6 8h36', 'M8 30L40 6', 'M6 10c8 26 24 26 36 0', 'M8 6l32 24']
  return <Options locked={locked} right={String(right)} onPick={(x) => onPick(Number(x))} items={d.map((p, k) => ({ id: String(k + 1), node: <span className="tone-opt"><svg width="48" height="36" viewBox="0 0 48 36" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"><path d={p} /></svg>{['1st, high', '2nd, rising', '3rd, low', '4th, falling'][k]}</span> }))} />
}

function Typed({ ex, locked, judge }: { ex: Extract<Exercise, { kind: 'type' }>; locked: boolean; judge: (v: Verdict) => void }) {
  const [v, setV] = useState(''), box = useRef<HTMLInputElement>(null), w = ex.word
  useEffect(() => { const t = setTimeout(() => box.current?.focus({ preventScroll: true }), 300); return () => clearTimeout(t) }, [])
  const check = (e?: React.FormEvent) => { e?.preventDefault(); if (locked || !v.trim()) return; void play(w.a); judge({ ok: v.trim() === w.h || samePinyin(v, w.p), right: `${w.h} ${w.p}`, note: `${w.h} ${w.p}, ${w.g}` }) }
  return <><h2 className="ask">Type it in pinyin</h2><div className="prompt en">{w.g}</div>
    <form onSubmit={check}><input ref={box} className="typed" value={v} readOnly={locked} onChange={(e) => setV(e.target.value)} aria-label="Your answer in pinyin" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="pinyin or 汉字" /></form>
    <p className="hint center">Tones and spaces don't matter here. {[...w.h].length === 1 ? 'One character.' : `${[...w.h].length} characters.`}</p>
    <div className="push" />{!locked && <Button icon="check" disabled={!v.trim()} onClick={() => check()}>Check</Button>}</>
}

function Match({ ex, next }: { ex: Extract<Exercise, { kind: 'match' }>; next: () => void }) {
  const [left] = useState(() => shuffle(ex.words)), [right] = useState(() => shuffle(ex.words))
  const [a, setA] = useState<string>(), [b, setB] = useState<string>(), [gone, setGone] = useState<string[]>([]), [bad, setBad] = useState(false), [slip, setSlip] = useState<[string, string]>()
  const pick = (side: 'a' | 'b', h: string) => {
    if (bad) return
    if (side === 'a') void play(words[h].a)
    const x = side === 'a' ? h : a, y = side === 'b' ? h : b
    setA(x); setB(y)
    if (!x || !y) return
    if (x === y) { cue('right'); setSlip(undefined); setGone((g) => [...g, x]); setA(undefined); setB(undefined) }
    else { cue('wrong'); answer(false, x, 'meaning', y, 0.5); setSlip([x, y]); setBad(true); setTimeout(() => { setBad(false); setA(undefined); setB(undefined) }, 450) }
  }
  const all = gone.length === ex.words.length
  const cls = (h: string, sel?: string) => `option ${gone.includes(h) ? 'gone' : sel === h ? (bad ? 'wrong' : 'picked') : ''}`
  return <><h2 className="ask">Match the pairs</h2><div className="match">
    <div>{left.map((w) => <motion.button whileTap={{ scale: 0.95 }} key={w.h} disabled={gone.includes(w.h)} className={cls(w.h, a)} onClick={() => pick('a', w.h)}><b lang="zh-CN">{w.h}</b></motion.button>)}</div>
    <div>{right.map((w) => <motion.button whileTap={{ scale: 0.95 }} key={w.h} disabled={gone.includes(w.h)} className={cls(w.h, b)} onClick={() => pick('b', w.h)}>{w.g}</motion.button>)}</div></div>
    <p className="hint center" role="status">{slip && <><b lang="zh-CN">{slip[0]}</b> is {words[slip[0]].g}. “{words[slip[1]].g}” is <b lang="zh-CN">{slip[1]}</b>.</>}</p><div className="push" /><Button disabled={!all} onClick={next}>Continue</Button></>
}

function Build({ ex, locked, judge }: { ex: Extract<Exercise, { kind: 'build' | 'dictate' }>; locked: boolean; judge: (v: Verdict) => void }) {
  const [used, setUsed] = useState<number[]>([]), on = useStore((s) => s.pinyin)
  const py = useMemo(() => Object.fromEntries(ex.sentence.t.map((t, i) => [t, ex.sentence.p[i]])), [ex])
  const know = useStore((s) => s.know), fade = useStore((s) => s.fade), plain = (h: string) => fade && (know[h]?.ok ?? 0) >= 4 && know[h].run >= 2
  const check = () => { void play(ex.sentence.a); const given = used.map((i) => ex.bank[i]); judge({ ok: sentenceOk(ex.sentence, given), right: spoken(ex.sentence).join(' ') }) }
  const tile = (i: number, act: () => void) => <motion.button layoutId={`t${i}`} transition={spring} key={i} disabled={locked} className="tile" onClick={act}>{on && !plain(ex.bank[i]) && <small>{words[ex.bank[i]]?.p ?? py[ex.bank[i]]}</small>}<b lang="zh-CN">{ex.bank[i]}</b></motion.button>
  return <><h2 className="ask">{ex.kind === 'dictate' ? 'Build what you hear' : 'Say it in Chinese'}</h2>{ex.kind === 'dictate' ? <><Auto a={ex.sentence.a} /><div className="prompt"><Say a={ex.sentence.a} label="Play the sentence" />{locked && <p>{ex.sentence.en}</p>}</div></> : <div className="prompt en">{ex.sentence.en}</div>}
    <div className="line-up" aria-label="Your sentence">{used.map((i) => tile(i, () => setUsed(used.filter((x) => x !== i))))}</div>
    <div className="bank">{ex.bank.map((h, i) => used.includes(i) ? <span className="tile ghost" key={i}>{on && !plain(h) && <small>{words[h]?.p ?? py[h]}</small>}<b>{h}</b></span> : tile(i, () => { if (words[h] && ex.kind === 'build') void play(words[h].a); setUsed([...used, i]) }))}</div>
    <div className="push" />{!locked && <Button icon="check" disabled={!used.length} onClick={check}>Check</Button>}</>
}
