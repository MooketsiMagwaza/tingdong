import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { cue, play, stop } from '../audio'
import type { Word } from '../content'
import { SayIt } from '../ear'
import { shuffle } from '../lesson'
import { addXp, mark, set, toneAnswer } from '../store'
import { Art, Button, Icon, Meter, spring, useLeave } from '../ui'
import { Shape } from './Tones'

/** What a tone does, what it feels like, and the sound ma in it. */
const FOUR = [
  { t: 1, zh: '妈', p: 'mā', en: 'mum', name: 'First tone', how: 'High and flat. Hold it, like singing one long note.', hand: 'Move your hand straight across, up high.', art: 'cat_sing', more: ['tang1', 'yi1'] },
  { t: 2, zh: '麻', p: 'má', en: 'hemp', name: 'Second tone', how: 'It climbs, like asking “what?”', hand: 'Lift your hand from your chest to your eyes.', art: 'cat_hm', more: ['tang2', 'yi2'] },
  { t: 3, zh: '马', p: 'mǎ', en: 'horse', name: 'Third tone', how: 'Low. It sinks to the bottom of your voice and comes up a little.', hand: 'Dip your hand down, as if scooping water.', art: 'panda_shy', more: ['tang3', 'yi3'] },
  { t: 4, zh: '骂', p: 'mà', en: 'to scold', name: 'Fourth tone', how: 'It falls fast, like a firm “no!”', hand: 'Chop down.', art: 'goose_horn', more: ['tang4', 'yi4'] },
]
const clip = (t: number, s = 'ma') => `syllables/${s}${t}`
const word = (k: number): Word => ({ ...FOUR[k], h: FOUR[k].zh, g: FOUR[k].en, a: clip(k + 1), t: [k + 1], u: 1, l: 1, f: 0 }) as unknown as Word
/** Two very different tones first, then the ones that sound alike, then all four. */
const ROUNDS: [string, number, number[]][] = [['ma', 1, [1, 4]], ['tang', 4, [1, 4]], ['yi', 1, [1, 4]], ['ma', 3, [2, 3]], ['shu', 2, [2, 3]], ['tang', 3, [2, 3]], ['shi', 4, [1, 2, 3, 4]], ['ba', 2, [1, 2, 3, 4]], ['yi', 3, [1, 2, 3, 4]], ['shu', 1, [1, 2, 3, 4]]]
const LAST = 5 + ROUNDS.length + 1

/** The very first lesson: what tones are, before anything asks about them. Nothing here can be failed. */
export function First({ onDone, onExit }: { onDone: () => void; onExit: () => void }) {
  const [i, setI] = useState(0), [leave, leaving] = useLeave(i > 0 && i < LAST, onExit, 'You can start again whenever you like. It takes about four minutes.')
  const next = () => { stop(); setI((n) => n + 1) }, done = () => { set((s) => ({ heard: [...new Set([...s.heard, 'first-tones'])] })) }
  useEffect(() => () => stop(), [])
  const end = () => { done(); mark('ears'); addXp(10); onDone() }
  useEffect(() => { if (i === LAST) cue('done') }, [i])
  return <div className="full lesson first-tones"><header className="lesson-top"><button onClick={leave} aria-label="Leave"><Icon n="close" size={26} /></button><Meter v={i / LAST} label="Progress" /></header>{leaving}
    <AnimatePresence mode="wait"><motion.div key={i} className="stage-area" initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -40, opacity: 0, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 320, damping: 28 }}>
      {i === 0 && <><h2 className="ask">One sound, four words</h2><p>In Chinese the tune of your voice is part of the word. Tap each one and listen. You don’t have to remember them yet.</p>
        <div className="ma">{FOUR.map((f) => <motion.button key={f.t} whileTap={{ scale: 0.94 }} onClick={() => void play(clip(f.t))}><span className="hz" lang="zh-CN">{f.zh}</span><b>{f.p}</b><small>{f.en}</small><Icon n="sound" size={18} /></motion.button>)}</div>
        <p className="hint">Each syllable has one of four tones. The little mark over the vowel draws the tune.</p><div className="push" /><Button onClick={next}>Show me the four</Button><button className="later" onClick={() => { done(); onDone() }}>I know the tones already</button></>}
      {i >= 1 && i <= 4 && <One f={FOUR[i - 1]} next={next} />}
      {i >= 5 && i < LAST - 1 && <Which key={i} at={i - 5} next={next} />}
      {i === LAST - 1 && <Aloud next={next} />}
      {i === LAST && <div className="end"><Art name="trio_finish" className="end-art" /><h1>Now you hear them</h1><p>Nobody gets tones right on the first day. The course comes back to them a few minutes at a time, and the marks are always there to help.</p><p className="hint">Some small words, like 吗, have no tone at all. They are short and light, and written without a mark.</p><Button onClick={end}>On to your first words</Button></div>}
    </motion.div></AnimatePresence></div>
}
function One({ f, next }: { f: (typeof FOUR)[number]; next: () => void }) {
  const [n, setN] = useState(0), hear = () => { setN((x) => x + 1); void play(clip(f.t)) }
  useEffect(() => { const t = setTimeout(hear, 450); return () => clearTimeout(t) }, [])
  return <><h2 className="ask">{f.name}</h2><button className="tone-big" onClick={hear} aria-label={`Hear ${f.p}`}><Shape key={n} t={f.t} w={150} /><b>{f.p}</b><Icon n="sound" size={24} /></button>
    <p className="tone-how"><b>{f.how}</b><br />{f.hand}</p><div className="also"><span>The same tune on other sounds:</span>{f.more.map((s) => <button key={s} className="pill" onClick={() => void play(`syllables/${s}`)}><Icon n="play" size={16} /> {s.slice(0, -1)}</button>)}</div>
    <Art name={f.art} className="primer-art" /><div className="push" /><Button onClick={next}>I said it out loud</Button></>
}
function Which({ at, next }: { at: number; next: () => void }) {
  const [syl, t, from] = ROUNDS[at], [got, setGot] = useState<number[]>([]), right = got.includes(t), list = useMemo(() => (from.length === 2 && at % 2 ? shuffle([...from]) : from), [])
  useEffect(() => { const x = setTimeout(() => void play(clip(t, syl)), 350); return () => clearTimeout(x) }, [])
  const pick = (n: number) => { if (right || got.includes(n)) return; if (!got.length) toneAnswer(t, n); setGot([...got, n]); cue(n === t ? 'right' : 'wrong'); void play(clip(n, syl)) }
  return <><h2 className="ask">Which tune is it?</h2>{at === 0 && <p>Just two to choose from. Listen as often as you like.</p>}{at === 3 && <p>These two are the hard pair. One climbs, one stays low.</p>}{at === 6 && <p>Now all four.</p>}
    <button className="say-main lone" onClick={() => void play(clip(t, syl))} aria-label="Hear it again"><Icon n="sound" size={30} /></button>
    <div className="four">{list.map((n) => <motion.button key={n} whileTap={{ scale: 0.95 }} className={got.includes(n) ? (n === t ? 'yes' : 'not') : ''} onClick={() => pick(n)}><Shape t={n} w={56} /><b>{FOUR[n - 1].name.split(' ')[0]}</b><small>{['high, flat', 'climbs', 'low', 'falls'][n - 1]}</small></motion.button>)}</div>
    <p className="told-line" role="status">{right ? (got.length === 1 ? 'Yes!' : 'That’s the one.') : got.length ? `That was the ${FOUR[got[got.length - 1] - 1].name.toLowerCase()} you just heard. Listen to the question again.` : ''}</p>
    <div className="push" /><motion.div animate={right ? { scale: [1, 1.03, 1] } : {}} transition={spring}><Button disabled={!right} onClick={next}>Next</Button></motion.div></>
}
function Aloud({ next }: { next: () => void }) {
  const [k, setK] = useState(0)
  return <><h2 className="ask">Now you</h2><p>Hear it, then say it. Overdo it: too much tune is better than too little. Skip this if you can’t talk right now.</p>
    <div className="pick">{FOUR.map((f, i) => <button key={f.t} aria-pressed={i === k} onClick={() => setK(i)}>{f.p}</button>)}</div>
    <button className="tone-big" onClick={() => void play(clip(k + 1))} aria-label={`Hear ${FOUR[k].p}`}><Shape key={k} t={k + 1} w={130} /><b>{FOUR[k].p}</b><Icon n="sound" size={24} /></button><SayIt key={k} w={word(k)} />
    <div className="push" /><Button onClick={() => (k < 3 ? setK(k + 1) : next())}>{k < 3 ? 'The next one' : 'Done'}</Button></>
}
