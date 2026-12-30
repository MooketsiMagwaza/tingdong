import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { cue, play, stop } from '../audio'
import { units } from '../content'
import { shuffle } from '../lesson'
import { blocks, charLevel, charList, chars, wordsWith, type Block } from '../more'
import { praise } from '../praise'
import { strength, type Grade } from '../srs'
import { addXp, dueChars, get, gradeChar, mark, newChars, set, toneAnswer, useStore } from '../store'
import { Art, Button, Icon, Mark, Meter, Ring, Say, Seg, Sheet, Digits, useLeave } from '../ui'
import { LEVELS } from './Words'
import { Options, ToneOptions } from './Lesson'
import { Strokes } from './Strokes'
import type { Go } from '../App'

const sound = (c: string) => (chars[c].s ? `syllables/${chars[c].s}` : wordsWith(c)[0]?.a ?? '')

export function Characters({ go }: { go: Go }) {
  const mine = useStore((s) => s.chars), due = useStore((s) => dueChars(s)), write = useStore((s) => s.write)
  const [lv, setLv] = useState<1 | 2>(1), [open, setOpen] = useState<string | null>(null), [block, setBlock] = useState<Block | null>(null)
  const all = charList.filter((c) => charLevel(c) === lv), met = all.filter((c) => mine[c.c]).length, solid = all.filter((c) => strength(mine[c.c]) >= 3).length, next = newChars({ chars: mine } as never, 5)
  return <div className="page">
    <section className="lead green"><div><h1>Characters</h1><p>See how each one is built, hang a story on it, then write it from memory.</p></div><Art name="brush" className="lead-art" /></section>
    <div className="score-row"><Ring pct={(met / all.length) * 100} size={104} thick={11}><b><Digits n={met} /></b></Ring><div><Seg label="Level" value={lv} options={[[1, 'HSK 1'], [2, 'HSK 2']]} onPick={setLv} /><p>{met} of {all.length} met, {solid} sticking.</p></div></div>
    {due.length > 0 && <Button tone="orange" icon="again" onClick={() => go({ t: 'chars', list: due.slice(0, 15), mode: 'review' })}>{`Review ${Math.min(15, due.length)} character${due.length === 1 ? '' : 's'}`}</Button>}
    {next.length > 0 && <Button icon="brush" onClick={() => go({ t: 'chars', list: next, mode: 'learn' })}>{`Learn ${next.join(' ')}`}</Button>}
    <label className="row"><span>Write by hand<small>Off: recognise them instead</small></span><input type="checkbox" role="switch" checked={write} onChange={(e) => set({ write: e.target.checked })} /></label>
    <h2>Building blocks</h2><p>Nearly every character is made of these. Learn them once and new characters stop looking random.</p>
    {blocks.map((b) => <div key={b.title} className="blocks"><small>{b.title}</small><div>{b.items.map((x) => <motion.button key={x.c} whileTap={{ scale: 0.92 }} onClick={() => setBlock(x)}><b lang="zh-CN">{x.c}</b><span>{x.g.replace(/ \(.*\)/, '')}</span></motion.button>)}</div></div>)}
    <h2>Every character</h2>
    <div className="vocab chars">{units.filter((u) => u.level === lv).map((u) => { const cs = all.filter((c) => c.u === u.n); return cs.length > 0 && <div key={u.n}><small>{u.n}. {u.title}</small><div>{cs.map((c) => { const s = strength(mine[c.c]); return <button key={c.c} lang="zh-CN" className={`h${s}`} title={`${c.p}, ${c.g}. ${LEVELS[s]}`} onClick={() => setOpen(c.c)}>{c.c}</button> })}</div></div> })}</div>
    <Sheet open={!!block} onClose={() => setBlock(null)} label="Building block">{block && <div className="word-sheet"><div className="big hz" lang="zh-CN">{block.c}</div><div className="py">{block.g}</div><p>{block.tip}</p>
      <div className="chips center">{block.eg.map((c) => <button key={c} className="chip" onClick={() => { setBlock(null); setOpen(c) }}><b lang="zh-CN">{c}</b>{chars[c].g.split(/[;,(]/)[0]}</button>)}</div></div>}</Sheet>
    <CharSheet c={open} onClose={() => setOpen(null)} onOpen={setOpen} />
  </div>
}

export function Parts({ c }: { c: string }) {
  const k = chars[c]
  if (k.parts.length === 1 && k.parts[0][0] === c) return null
  return <><div className="parts-row">{k.parts.map(([g, m], i) => <motion.span key={i} initial={{ opacity: 0, y: 14, rotate: i % 2 ? 6 : -6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.15 + i * 0.1, type: 'spring', stiffness: 300, damping: 18 }}><b lang="zh-CN">{g}</b><small>{m}</small>{k.by?.[0] === g && <em>sound</em>}</motion.span>)}</div>{k.by && <p className="hint"><b lang="zh-CN">{k.by[0]}</b> {k.by[1]} hints at how it’s said: {k.p}.</p>}</>
}
export function CharSheet({ c, onClose, onOpen }: { c: string | null; onClose: () => void; onOpen?: (c: string) => void }) {
  const [mode, setMode] = useState<'show' | 'trace' | 'recall'>('show'), [n, setN] = useState(0), card = useStore((s) => (c ? s.chars[c] : undefined))
  useEffect(() => { setMode('show'); setN(0) }, [c])
  const k = c ? chars[c] : null
  return <Sheet open={!!k} onClose={onClose} label={k ? `Character: ${k.g}` : 'Character'}>{k && <div className="word-sheet" key={k.c}>
    <Strokes c={k.c} mode={mode} replay={n} size={210} onDone={() => setMode('show')} />
    <div className="pair"><button className="pill" onClick={() => { setMode('show'); setN(n + 1) }}><Icon n="again" size={18} /> Watch</button><button className="pill" onClick={() => { setMode('recall'); setN(n + 1) }}><Icon n="brush" size={18} /> Write it</button></div>
    <div className="py">{k.p}</div><div className="gl">{k.g}</div><Say a={sound(k.c)} label={k.c} />
    <Parts c={k.c} /><p className="hook">{k.hook}</p>
    <ul className="wordlist">{wordsWith(k.c).slice(0, 6).map((w) => <li key={w.h}><button onClick={() => void play(w.a)}><b lang="zh-CN">{w.h}</b><span>{w.p}</span><em>{w.g}</em></button><Say small a={w.a} label={w.h} /></li>)}</ul>
    <p className="hint">{LEVELS[strength(card)]}. The picture is a memory aid, not always the true history.</p>
    {!card && onOpen && <button className="pill" onClick={() => { gradeChar(k.c, 'good') }}>I know this one</button>}
  </div>}</Sheet>
}

type Step = { k: 'meet' | 'trace' | 'recall' | 'pick' | 'name' | 'tone'; c: string }
/** Learn: meet and trace each, then write them all from memory, then tell them apart. Review: write each from its meaning. */
/** Written characters get their tone asked for too, so shape and sound are learned as one thing. */
const toned = (c: string) => /[1-4]$/.test(chars[c].s ?? '')
export function CharRun({ list, mode, onExit, more }: { list: string[]; mode: 'learn' | 'review'; onExit: () => void; more?: () => void }) {
  const write = useMemo(() => get().write, [])
  const [steps, setSteps] = useState<Step[]>(() => {
    if (mode === 'review') return list.flatMap((c, i) => [{ k: write ? 'recall' : i % 2 ? 'name' : 'pick', c }, ...(i % 3 === 2 && toned(c) ? [{ k: 'tone', c }] : [])] as Step[])
    return [...list.flatMap((c) => [{ k: 'meet', c }, ...(write ? [{ k: 'trace', c }] : [])] as Step[]), ...shuffle(list).flatMap((c) => [{ k: write ? 'recall' : 'name', c }, ...(toned(c) ? [{ k: 'tone', c }] : [])] as Step[]), ...shuffle(list).map((c) => ({ k: 'pick', c }) as Step)]
  })
  const [i, setI] = useState(0), [done, setDone] = useState<{ ok: boolean; say: string } | null>(null), [give, setGive] = useState(false), [slips, setSlips] = useState<Record<string, number>>({}), [end, setEnd] = useState(false), [run, setRun] = useState(0)
  const st = steps[i], k = chars[st?.c], [leave, leaving] = useLeave(i > 1 && !end, onExit, mode === 'learn' ? 'These characters would start from the beginning next time.' : 'The ones you’ve written are saved. The rest stay due.')
  useEffect(() => () => stop(), [])
  useEffect(() => { if (st && st.k !== 'name' && st.k !== 'tone') { const t = setTimeout(() => void play(sound(st.c)), 400); return () => clearTimeout(t) } }, [i])
  const mark1 = (ok: boolean, bad: number) => {
    setDone({ ok, say: praise(ok, { run: ok ? run + 1 : 0, n: i, hard: st.k === 'recall' && bad === 0 }) }); setRun(ok ? run + 1 : 0); cue(ok ? 'right' : 'wrong')
    if (!ok) { setSlips({ ...slips, [st.c]: (slips[st.c] ?? 0) + 1 }); setSteps((s) => [...s, st]) }
    if (mode === 'review' && st.k !== 'tone') gradeChar(st.c, (ok ? (bad > 2 ? 'hard' : 'good') : 'again') as Grade)
  }
  const next = () => {
    setDone(null); setGive(false)
    if (i + 1 < steps.length) return setI(i + 1)
    if (mode === 'learn') list.forEach((c) => gradeChar(c, slips[c] ? 'hard' : 'good'))
    mark('chars'); addXp(mode === 'learn' ? 12 : 5); cue('done'); setEnd(true)
  }
  const opts = useMemo(() => {
    if (!st || (st.k !== 'pick' && st.k !== 'name')) return []
    const parts = new Set(chars[st.c].parts.map((p) => p[0])), pool = charList.filter((x) => x.c !== st.c && x.u <= Math.max(3, chars[st.c].u) && x.g !== chars[st.c].g)
    const near = shuffle(pool.filter((x) => x.parts.some((p) => parts.has(p[0])))), out = [st.c]
    for (const x of [...near.slice(0, 2), ...shuffle(pool)]) if (out.length < 4 && !out.includes(x.c) && !out.some((o) => chars[o].g === x.g)) out.push(x.c)
    return shuffle(out)
  }, [i, steps])
  if (end) return <div className="full end"><Art name="brush" className="end-art sq" /><h1>{mode === 'learn' ? 'Yours now' : 'All written'}</h1><p className="scrawl">{Object.keys(slips).length ? `${Object.keys(slips).join(' ')} will come back soon` : 'not one slip'}</p>
    <div className="written">{list.map((c, n) => <motion.span key={c} className="hz" lang="zh-CN" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.15 + n * 0.07, type: 'spring', stiffness: 320, damping: 16 }}>{c}<Mark ok={!slips[c]} size={22} /></motion.span>)}</div>{more ? <><Button onClick={more}>Now five new ones</Button><button className="later" onClick={onExit}>That’s enough for today</button></> : <Button onClick={onExit}>Done</Button>}</div>
  return <div className="full lesson"><header className="lesson-top"><button onClick={leave} aria-label="Leave"><Icon n="close" size={26} /></button><Meter v={i / steps.length} label="Progress" /></header>{leaving}
    <motion.div key={i} className="stage-area" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}>
      {st.k === 'meet' && <><h2 className="ask">New character</h2><div className="mid"><Strokes c={st.c} mode="show" size={200} /><div className="py">{k.p}</div><div className="gl">{k.g}</div><Parts c={st.c} /><p className="hook">{k.hook}</p><small className="hint">A memory aid, not always the true history.</small><Say a={sound(st.c)} label={st.c} />
        <div className="chips center">{wordsWith(st.c).slice(0, 3).map((w) => <button key={w.h} className="chip" onClick={() => void play(w.a)}><b lang="zh-CN">{w.h}</b>{w.g.split(/[;,]/)[0]}</button>)}</div></div><div className="push" /><Button onClick={next}>{write ? 'Now trace it' : 'Got it'}</Button></>}
      {(st.k === 'trace' || st.k === 'recall') && <><h2 className="ask">{st.k === 'trace' ? 'Trace it' : 'Write it from memory'}</h2><div className="mid"><div className="py">{k.p}</div><div className="gl">{k.g}</div>
        <Strokes c={st.c} mode={give ? 'show' : st.k} size={270} onDone={(m) => (st.k === 'trace' ? next() : mark1(m <= 4, m))} />
        {give ? <p className="hook">{k.hook}</p> : <p className="hint">{st.k === 'trace' ? 'Follow the pale outline, stroke by stroke.' : 'After three misses the next stroke shows itself.'}</p>}</div>
        <div className="push" />{!done && (give ? <Button onClick={() => { mark1(false, 9) }}>I'll try again later</Button> : <button className="later" onClick={() => (st.k === 'trace' ? next() : setGive(true))}>{st.k === 'trace' ? 'Skip the tracing' : "I can't remember it"}</button>)}</>}
      {st.k === 'pick' && <><h2 className="ask">Which one means…</h2><div className="prompt en">{k.g}</div><Options locked={!!done} right={st.c} items={opts.map((c) => ({ id: c, node: <><b lang="zh-CN">{c}</b>{done && <small>{chars[c].p}, {chars[c].g}</small>}</> }))} onPick={(c) => { void play(sound(st.c)); mark1(c === st.c, 0) }} /></>}
      {st.k === 'tone' && <><h2 className="ask">And its tone?</h2><div className="prompt"><span className="hz big" lang="zh-CN">{st.c}</span><p>{k.g}</p></div><ToneOptions locked={!!done} right={Number(k.s!.slice(-1))} onPick={(t) => { const real = Number(k.s!.slice(-1)); toneAnswer(real, t); void play(sound(st.c)); mark1(t === real, 0) }} /></>}
      {st.k === 'name' && <><h2 className="ask">What does this mean?</h2><div className="prompt"><span className="hz big" lang="zh-CN">{st.c}</span></div><Options locked={!!done} right={st.c} items={opts.map((c) => ({ id: c, node: <>{chars[c].g}{done && <small>{chars[c].p}</small>}</> }))} onPick={(c) => { void play(sound(st.c)); mark1(c === st.c, 0) }} /></>}
    </motion.div>
    {done && <motion.footer className={`verdict ${done.ok ? 'ok' : 'no'}`} initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} role="status"><div className="verdict-top"><Mark ok={done.ok} /><h2>{done.say}</h2></div>{!done.ok && <p>{st.c} {k.p}. {st.k === 'tone' ? `Tone ${k.s!.slice(-1)}.` : k.hook}</p>}<Button tone={done.ok ? 'paper' : 'ink'} onClick={next}>Continue</Button></motion.footer>}
  </div>
}
