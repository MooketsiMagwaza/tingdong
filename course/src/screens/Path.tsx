import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { nodes, units, words, type PathNode, type Unit } from '../content'
import { CARDS_AT_ONCE, CHARS_AT_ONCE, dueAll, dueChars, FULL, get, knowsTones, minutes, newChars, plan, reached, sayable, today, useStore, type Todo } from '../store'
import { shuffle } from '../lesson'
import { grammar, charList } from '../more'
import { MIXED } from '../quiz'
import { Art, Button, Digits, Icon, Mark, Ring, Sheet, Say, spring } from '../ui'
import { Pal } from '../pal'
import { Keep } from '../keep'
import { Daily } from '../daily'
import { Point } from './Grammar'
import { poolFor } from './Quiz'
import { WordSheet } from './Words'
import type { ToneMode } from './Tones'
import type { Go, Task } from '../App'
import { Rail } from './Rail'

const TONES = ['orange', 'amber', 'pink', 'sage', 'ink']
const X = [0, 62, 88, 40, -34, -76]

export function Path({ go }: { go: Go }) {
  const at = useStore(reached), done = useStore((s) => s.done), day = useStore(today)
  const [pick, setPick] = useState<PathNode | null>(null), [tips, setTips] = useState<Unit | null>(null), [word, setWord] = useState<string | null>(null), [jump, setJump] = useState<Unit | null>(null)
  const here = useRef<HTMLDivElement>(null)
  const next = nodes[at]
  const steps = useStore(plan), todo = steps.find((x) => !x.done), open = (n: PathNode) => { const t: Task = n.kind === 'cards' ? { t: 'deck', list: n.words, id: n.id, step: 'lesson' } : { t: 'node', node: n }; go(knowsTones(get()) ? t : { t: 'first', then: t }) }
  const doneN = steps.filter((x) => x.done).length, left = minutes(steps), owed = useStore((s) => dueAll(s).length), full = !steps.some((x) => x.id === 'lesson')
  const begin = (x: Todo) => {
    const s = get()
    if (x.id === 'cards') { const list = dueAll(s).slice(0, CARDS_AT_ONCE); return list.length ? go({ t: 'deck', list, step: 'cards' }) : undefined }
    if (x.id === 'lesson') return open(next)
    if (x.id === 'chars') {
      const due = dueChars(s), fresh = due.length > 30 ? [] : newChars(s, 5)
      if (due.length) return go({ t: 'chars', list: due.slice(0, CHARS_AT_ONCE), mode: 'review', then: fresh })
      return go(fresh.length ? { t: 'chars', list: fresh, mode: 'learn' } : { t: 'chars', list: shuffle(charList).slice(0, 5).map((c) => c.c), mode: 'review' })
    }
    if (x.mode === 'first') return go({ t: 'first' })
    if (x.id === 'ears') return go(x.mode!.startsWith('s:') ? { t: 'sounds', at: Number(x.mode!.slice(2)) } : { t: 'tonerun', mode: x.mode as ToneMode })
    if (x.id === 'speak') { const all = sayable(s), u = next.unit, near = all.filter((l) => l.t.some((h) => words[h] && words[h].u >= u - 2)); return go({ t: 'speakrun', name: 'Say it out loud', items: shuffle([...shuffle(near).slice(0, 7), ...shuffle(all.filter((l) => !near.includes(l)))].slice(0, 10)), step: 'speak' }) }
    if (x.id === 'story') return go({ t: 'page', page: 'stories', open: x.mode })
    go({ t: 'quizrun', plan: { name: 'Picked for you', pool: poolFor('need', 1), skills: MIXED, count: 10, step: 'quiz' } })
  }
  return (
    <div className="path">
      <div className="side"><section className="today">
        <div className="today-top"><div><h1>{!todo ? 'Today is done.' : !doneN && !day.xp ? 'Ready when you are.' : doneN > 1 && steps.length - doneN <= 2 ? 'Nearly there.' : 'Good start.'}</h1>
          <p className="scrawl">{!todo ? 'see you tomorrow!' : `about ${left} minutes ${doneN ? 'to go' : 'today'}`}</p></div>
          <Ring pct={(doneN / steps.length) * 100} size={96} thick={12}><b><Digits n={doneN} />/{steps.length}</b></Ring></div>
        <ol className="plan-list">{steps.map((x) => <li key={x.id}><button className={x.done ? 'done' : x === todo ? 'now' : ''} onClick={() => begin(x)}><span className="tick">{x.done ? <Mark ok size={30} still /> : <i />}</span><b>{x.name}</b>{!x.done && (x.id === 'lesson' || x.note) && <small>{x.id === 'lesson' ? `Unit ${next.unit}, ${next.label.toLowerCase()}` : x.note}</small>}<Icon n="arrow" size={18} /></button></li>)}</ol>
        {full && <p className="hint">{owed > FULL ? `${owed} cards are due, so there’s no new lesson in today’s plan. Reviews keep what you have. You can still open one on the path.` : 'Reviews came first today. New lessons are back tomorrow.'}</p>}
        <div className="go-row"><Button onClick={() => (todo ? begin(todo) : open(next))}>{todo ? (doneN || day.xp ? 'Keep going' : 'Start today') : 'One more lesson'}</Button><button className="swipe-btn" onClick={() => go({ t: 'page', page: 'flow' })} aria-label="Swipe through words"><Icon n="up" size={26} /><small>Swipe</small></button></div>
        {at > 3 && <button className="later" onClick={() => here.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>Show my place on the path</button>}
      </section>
      <Pal /><Daily onWord={setWord} /><Keep /></div>
      {units.map((u) => {
        const own = nodes.map((n, i) => [n, i] as const).filter(([n]) => n.unit === u.n), first = own[0][1], locked = first > at
        return (
          <section key={u.n} className="unit" id={`unit-${u.n}`}>
            {(u.n === 1 || u.n === 16) && <h2 className="stage">HSK {u.level}<span className="scrawl">{u.level === 1 ? 'first 294 words' : '197 words more'}</span></h2>}
            <header className={`banner ${TONES[(u.n - 1) % 5]}`}>
              <div><h3>{u.n}. {u.title}</h3><p>{u.blurb}</p><b className="hz" lang="zh-CN">{u.zh}</b></div><Art name={`u${u.n}`} className="unit-art" />
              <div className="banner-actions"><button onClick={() => setTips(u)}>Words and tip</button>{locked && <button onClick={() => setJump(u)}>Jump here</button>}</div>
            </header>
            {u.n === 1 && <button className="lifeline" onClick={() => go({ t: 'page', page: 'phrases' })}><span className="hz" lang="zh-CN">请再说一遍</span><span><b>Say it again, please</b><small>Ten lifelines for when you’re lost. Worth learning first.</small></span><Icon n="arrow" size={18} /></button>}
            <div className="books">
              <Trail />
              {own.map(([n, i], k) => {
                const state = done[n.id] ? 'done' : i < at ? 'open' : i === at ? 'now' : 'locked'
                const face = n.kind === 'lesson' ? n.words[0] : n.kind === 'cards' ? '卡' : '考'
                return (
                  <div key={n.id} className="slot" style={{ translate: `${X[k] * (u.n % 2 ? 1 : -1)}px 0` }} ref={i === at ? here : undefined}>
                    <motion.button className={`book ${TONES[(u.n - 1 + (n.kind === 'lesson' ? 0 : 2)) % 5]} ${state} ${n.kind}`} disabled={state === 'locked'} onClick={() => setPick(n)}
                      whileTap={{ scale: 0.9 }} whileHover={{ y: -4 }} initial={false} animate={{ rotate: [-4, 3, -2, 5, -5, 2][k] }} transition={spring} aria-label={`Unit ${u.n} ${n.label}, ${state === 'now' ? 'next up' : state}`}>
                      <span className="hz" lang="zh-CN">{face}</span>{state === 'locked' && <Icon n="lock" size={16} />}
                      {state === 'done' && <i className="stamp" lang="zh-CN">好</i>}
                    </motion.button>
                    {state === 'now' && <motion.span className="start" animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>start here</motion.span>}
                  </div>)
              })}
            </div>
          </section>)
      })}
      <Rail here={next?.unit ?? 1} />
      <Sheet open={!!pick} onClose={() => setPick(null)} label="Lesson">
        {pick && <div className="stack"><h2>{units[pick.unit - 1].title}, {pick.label.toLowerCase()}</h2>
          <p>{pick.kind === 'cards' ? 'Flip through the words so far in this unit.' : pick.kind === 'check' ? 'Everything in the unit, mixed up.' : 'New in this lesson:'}</p>
          {pick.kind === 'lesson' && <div className="chips">{pick.words.map((h) => <button key={h} className="chip" onClick={() => { setPick(null); setWord(h) }}><b lang="zh-CN">{h}</b>{words[h].g.split(/[;,]/)[0]}</button>)}</div>}
          <Button onClick={() => { const n = pick; setPick(null); open(n) }}>{done[pick.id] ? 'Go again' : 'Start'}</Button></div>}
      </Sheet>
      <Sheet open={!!tips} onClose={() => setTips(null)} label="Unit words">
        {tips && <div className="stack"><h2>{tips.title} <span lang="zh-CN">{tips.zh}</span></h2><Art name={`u${tips.n}`} className="tip-art" /><p className="tip">{tips.tip}</p>
          {grammar.filter((g) => g.u === tips.n).map((g) => <div key={g.title} className="point"><h3>{g.title}</h3><Point g={g} /></div>)}
          <ul className="wordlist">{tips.words.map((h) => <li key={h}><button onClick={() => { setTips(null); setWord(h) }}><b lang="zh-CN">{h}</b><span>{words[h].p}</span><em>{words[h].g}</em></button><Say small a={words[h].a} label={h} /></li>)}</ul></div>}
      </Sheet>
      <Sheet open={!!jump} onClose={() => setJump(null)} label="Jump ahead">
        {jump && <div className="stack"><h2>Jump to {jump.title}?</h2><p>Answer 12 questions on earlier units. Get 10 right and everything up to here opens.</p><Button onClick={() => { const u = jump; setJump(null); go({ t: 'skip', unit: u.n }) }}>Take the test</Button></div>}
      </Sheet>
      <WordSheet h={word} onClose={() => setWord(null)} />
    </div>
  )
}
const Trail = () => <span className="trail" aria-hidden />
