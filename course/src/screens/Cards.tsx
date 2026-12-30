import { AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cue, say, stop } from '../audio'
import { allWords, share, units, words } from '../content'
import { shuffle } from '../lesson'
import { chars, examples } from '../more'
import { inWords, newCard, review, strength, type Grade } from '../srs'
import { addCards, cardOf, cardWord, dropOwn, dueAll, finish, gainHeart, get, gradeCard, hearts, mark, newWords, set, useStore, wordOf, type Own as OwnWord, type Step } from '../store'
import { Art, Button, Digits, Icon, Mark, Meter, Ruby, Say, Seg, tilt, useBack } from '../ui'
import type { Go } from '../App'

type Side = '' | 'r:' | 'l:'
const SRC: [string, string][] = [['met', 'All I’ve met'], ['hard', 'Hard ones'], ['1', 'HSK 1'], ['2', 'HSK 2'], ['unit', 'One unit']]
export function CardsTab({ go }: { go: Go }) {
  const s = useStore((x) => x), cards = s.cards, due = dueAll(s).length, known = Object.keys(cards).filter((h) => words[h]), fresh = newWords(s, 10), mine = Object.values(s.own).sort((a, b) => b.at - a.at)
  const [src, setSrc] = useState('met'), [side, setSide] = useState<Side>(''), [n, setN] = useState(20), [unit, setUnit] = useState(1)
  const weak = known.filter((h) => cards[h].lapses > 0 || strength(cards[h]) <= 1 || s.slips[h])
  const list = src === 'met' ? known : src === 'hard' ? weak : src === 'unit' ? units[unit - 1].words : allWords.filter((w) => String(w.l) === src).map((w) => w.h)
  const solid = known.filter((h) => strength(cards[h]) >= 3).length
  return <div className="page">
    <section className="lead orange"><div><h1>Flashcards</h1><p>{due ? `${due} waiting. Little and often beats a lot at once.` : known.length ? 'All caught up. Learn some new ones?' : 'Every HSK 1 and 2 word, ready when you are.'}</p></div><Art name="quiz" className="lead-art" /></section>
    <div className="facts three"><div><b><Digits n={known.length} /></b><small>of 491 met</small></div><div><b><Digits n={solid} /></b><small>sticking</small></div><div><b><Digits n={due} /></b><small>due now</small></div></div>
    <div className="heard-share"><Meter v={share(known)} label="Share of everyday speech" /><p>{known.length ? <>The words you’ve met make up <b>{Math.round(share(known) * 100)}%</b> of what people say in films and on television.</> : <>All 491 words make up <b>{Math.round(share(allWords.map((w) => w.h)) * 100)}%</b> of what people say in films and on television.</>}</p></div>
    {due > 0 && <Button icon="again" onClick={() => go({ t: 'deck', list: dueAll(get()).slice(0, 30), step: 'cards' })}>{due > 30 ? 'Review the first 30' : `Review ${due} card${due === 1 ? '' : 's'}`}</Button>}
    {fresh.length > 0 && <Button tone={due ? 'paper' : 'ink'} icon="plus" onClick={() => go({ t: 'deck', list: fresh })}>{`Learn ${fresh.length} new words`}</Button>}{fresh.length > 0 && <p className="hint">The ones said most often come first: {fresh.slice(0, 4).join(' ')} …</p>}
    <button className="swipe-card" onClick={() => go({ t: 'page', page: 'flow' })}><span><b>Swipe through words</b><small>One after another, as long as you like</small></span><Art name="goose_run" /></button>
    {mine.length > 0 && <Own list={mine} go={go} />}
    <h2>Make a deck</h2><div className="pick">{SRC.map(([k, t]) => <button key={k} aria-pressed={src === k} disabled={(k === 'met' && !known.length) || (k === 'hard' && !weak.length)} onClick={() => setSrc(k)}>{t}{k === 'hard' && weak.length > 0 && <small>{weak.length}</small>}</button>)}</div>
    {src === 'unit' && <select className="select" value={unit} onChange={(e) => setUnit(Number(e.target.value))} aria-label="Unit">{units.map((u) => <option key={u.n} value={u.n}>{u.n}. {u.title}</option>)}</select>}
    <div className="sides">{([['', '字 → a', 'Chinese first', 'orange'], ['r:', 'a → 字', 'English first', 'pink'], ['l:', '听', 'Sound first', 'sage']] as const).map(([k, z, t, c], i) => <motion.button key={t} aria-pressed={side === k} className={c} style={tilt(i)} whileTap={{ scale: 0.94 }} animate={{ y: side === k ? -6 : 0 }} onClick={() => setSide(k)}><b className="hz" lang="zh-CN">{z}</b><span>{t}</span></motion.button>)}</div>
    <Seg label="How many cards" value={n} options={[[10, '10'], [20, '20'], [50, '50'], [999, 'All']]} onPick={setN} />
    <Button tone="amber" icon="cards" disabled={!list.length} onClick={() => go({ t: 'deck', list: shuffle(list).slice(0, n).map((h) => side + h) })}>{`Shuffle ${Math.min(n, list.length)} cards`}</Button>
    <label className="row"><span>Test me both ways<small>Words you recognise come back English first, then by ear</small></span><input type="checkbox" role="switch" checked={s.both} onChange={(e) => set({ both: e.target.checked })} /></label>
    <button className="game" onClick={() => go({ t: 'page', page: 'dictionary' })}><span><b>All 491 words</b><small>Search and browse the whole dictionary</small></span><Icon n="search" /></button>
  </div>
}

/** What was saved while watching videos. These come back for review with everything else. */
function Own({ list, go }: { list: OwnWord[]; go: Go }) {
  const [all, setAll] = useState(false)
  return <section className="own"><div className="head"><h2>From your videos</h2><button className="pill" onClick={() => go({ t: 'deck', list: shuffle(list).slice(0, 20).map((o) => o.h) })}>Go through them</button></div>
    <ul className="wordlist tall">{list.slice(0, all ? 200 : 4).map((o) => <li key={o.h}><div><b lang="zh-CN">{o.h}</b><span>{o.p}</span><em>{o.g}</em>{o.line && o.line !== o.h && <small lang="zh-CN">{o.line}</small>}</div><button className="drop" onClick={() => dropOwn(o.h)} aria-label={`Remove ${o.h}`}><Icon n="close" size={18} /></button></li>)}</ul>
    {list.length > 4 && !all && <button className="pill" onClick={() => setAll(true)}>All {list.length}</button>}</section>
}

const GRADES: [Grade, string][] = [['again', 'Again'], ['hard', 'Hard'], ['good', 'Good'], ['easy', 'Easy']]
export function Deck({ list, nodeId, step, onExit }: { list: string[]; nodeId?: string; step?: Step; onExit: () => void }) {
  const [queue, setQueue] = useState(list), [i, setI] = useState(0), [flip, setFlip] = useState(false), [good, setGood] = useState(0), [bad, setBad] = useState<string[]>([]), [flash, setFlash] = useState<boolean | null>(null)
  const x = useMotionValue(0), tiltX = useTransform(x, [-160, 160], [-14, 14]), yes = useTransform(x, [30, 110], [0, 1]), no = useTransform(x, [-110, -30], [1, 0])
  const stored = useStore((s) => s), saved = useRef(false), dragged = useRef(false)
  const key = queue[i], side = key?.[1] === ':' ? key[0] : '', w = key ? cardWord(get(), wordOf(key)) : undefined, own = w && stored.own[w.h]
  useEffect(() => { const plain = list.filter((k) => k[1] !== ':'); if (plain.some((k) => !get().cards[k])) addCards(plain); return () => stop() }, [])
  useBack(true, onExit)
  // A word never seen is shown first and asked a few cards later.
  const shown = useRef(new Set<string>()), first = !!w && !side && !own && !shown.current.has(key) && !stored.cards[key]?.reps && !stored.know[key]
  const teach = () => { shown.current.add(key); setQueue((q) => [...q.slice(0, i + 1), ...q.slice(i + 1, i + 4), key, ...q.slice(i + 4)]); setFlip(false); setI(i + 1) }
  useEffect(() => { if (first) setFlip(true) }, [i])
  // Heard on the back of a card, except where the sound is the question.
  useEffect(() => { if (w && side === 'l' && !saved.current) void say(w.a, w.h) }, [i])
  useEffect(() => { if (flip && w && side !== 'l') void say(w.a, w.h) }, [flip, i])
  const eg = useMemo(() => { if (!w) return undefined; const l = examples(w.h).filter((s) => s.t.length > 2); return l[(get().cards[w.h]?.reps ?? 0) % Math.max(1, l.length)] }, [i])
  const grade = (g: Grade) => {
    if (flash !== null) return
    gradeCard(key, g); const ok = g !== 'again'; cue(ok ? 'right' : 'wrong'); setFlash(ok)
    if (ok) setGood((n) => n + 1); else { setQueue((q) => [...q, key]); setBad((b) => [...new Set([...b, wordOf(key)])]) }
    if ((i + 1) % 10 === 0 && hearts(get()) < 5) gainHeart()
    setTimeout(() => { setFlash(null); setFlip(false); x.set(0); setI(i + 1); if (ok && i + 1 >= queue.length && !saved.current) { saved.current = true; cue('done'); if (nodeId) finish(nodeId, list, 10); if (step) mark(step) } }, 420)
  }
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (!w) return; if (e.target instanceof HTMLButtonElement) return; if (first) { if (e.key === 'Enter') teach(); return } if (e.key === ' ') { e.preventDefault(); setFlip((f) => !f) } else if (flip && '1234'.includes(e.key)) grade(GRADES[Number(e.key) - 1][0]) }
    addEventListener('keydown', on); return () => removeEventListener('keydown', on)
  })
  if (!w) return <div className="full end"><Art name="done" className="end-art" /><h1>Deck finished</h1><p className="scrawl">{good} remembered{bad.length ? `, ${bad.length} to see again` : ', not one slip'}</p>{bad.length > 0 && <div className="chips center">{bad.map((h) => <span className="chip" key={h}><b lang="zh-CN">{h}</b>{cardWord(stored, h)?.g.split(/[;,]/)[0]}</span>)}</div>}<Button onClick={onExit}>Done</Button></div>
  const card = cardOf(stored, key) ?? newCard(Date.now()), hook = [...w.h].length === 1 ? chars[w.h]?.hook : undefined
  return <div className="full lesson">
    <header className="lesson-top"><button onClick={onExit} aria-label="Leave flashcards"><Icon n="close" size={26} /></button><Meter v={i / queue.length} label="Progress" /><span className="lives">{queue.length - i}</span></header>
    <div className="flash-area">
      <AnimatePresence mode="popLayout"><motion.div key={i} className="flash-wrap" style={{ x, rotate: tiltX }} drag={flip && !first ? 'x' : false} dragSnapToOrigin dragElastic={0.7} dragConstraints={{ left: 0, right: 0 }}
        onDragStart={() => { dragged.current = true }} onDragEnd={(_, d) => { setTimeout(() => { dragged.current = false }, 50); if (d.offset.x > 110) grade('good'); else if (d.offset.x < -110) grade('again') }}
        initial={{ y: 60, opacity: 0, scale: 0.92 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -80, opacity: 0, transition: { duration: 0.15 } }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
        <motion.div className="flash" role="button" tabIndex={0} aria-label={flip ? `${w.h}, ${w.g}` : side === 'r' ? `${w.g}. Tap to flip` : side === 'l' ? 'Listen. Tap to flip' : `${w.h}. Tap to flip`} onClick={() => !dragged.current && !first && setFlip(!flip)} onKeyDown={(e) => { if (!first && e.key === 'Enter' && e.target === e.currentTarget) setFlip(!flip) }} animate={{ rotateY: flip ? 180 : 0 }} transition={{ type: 'spring', stiffness: 180, damping: 18 }}>
          <div className={`face ${['orange', 'pink', 'sage'][i % 3]}`} aria-hidden={flip}>{side === 'r' ? <span className="front-en">{w.g}</span> : side === 'l' ? <Icon n="sound" size={92} /> : <span className="hz" lang="zh-CN">{w.h}</span>}<span className="scrawl">{side === 'r' ? 'say it in Chinese' : side === 'l' ? 'what was that?' : 'tap to flip'}</span></div>
          <div className="face back" aria-hidden={!flip}><span className="hz" lang="zh-CN">{w.h}</span><span className="py">{w.p}</span><span className="gl">{w.g}</span>{hook && <span className="hook">{hook}</span>}{own?.line && own.line !== w.h ? <span className="eg"><span lang="zh-CN">{own.line}</span><small>{own.en ?? 'heard in a video'}</small></span> : eg && !hook && <span className="eg"><Ruby s={eg} bare /><small>{eg.en}</small></span>}</div>
        </motion.div>
        <motion.span className="swipe ok" style={{ opacity: yes }}><Mark ok still size={74} /></motion.span><motion.span className="swipe no" style={{ opacity: no }}><Mark ok={false} still size={74} /></motion.span>
        {flash !== null && <span className="swipe"><Mark ok={flash} size={96} /></span>}</motion.div></AnimatePresence>
      {(flip || side) && <Say a={flip && eg && !hook && w.a ? [w.a, eg.a] : w.a} text={w.h} label={side === 'r' && !flip ? 'Play the answer' : w.p} />}
    </div>
    {first ? <Button icon={null} onClick={teach}>Got it, ask me soon</Button> : flip ? <div className="grades">{GRADES.map(([g, t]) => <motion.button whileTap={{ scale: 0.93 }} key={g} className={g} onClick={() => grade(g)}><b>{t}</b><small>{inWords(review(card, g, Date.now()).ivl)}</small></motion.button>)}</div>
      : <Button icon={null} onClick={() => setFlip(true)}>Show the answer</Button>}
    <p className="hint center">{first ? 'A new word. Say it after the voice.' : flip ? 'Or swipe right if you knew it, left if you didn’t.' : side === 'r' ? 'Out loud, before you look.' : 'Say it out loud first.'}</p>
  </div>
}
