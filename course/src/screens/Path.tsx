import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { nodes, units, words, type PathNode, type Unit } from '../content'
import { dueAll, get, newChars, plan, reached, today, useStore } from '../store'
import { shuffle } from '../lesson'
import { grammar, drills, charList } from '../more'
import { MIXED } from '../quiz'
import { Art, Button, Digits, Icon, Mark, Ring, Sheet, Say, spring } from '../ui'
import { Point } from './Grammar'
import { poolFor } from './Quiz'
import { WordSheet } from './Words'
import type { Go } from '../App'

const TONES = ['orange', 'green', 'pink', 'sage', 'ink']
const X = [0, 62, 88, 40, -34, -76]

export function Path({ go }: { go: Go }) {
  const at = useStore(reached), done = useStore((s) => s.done), goal = useStore((s) => s.goal), day = useStore(today)
  const [pick, setPick] = useState<PathNode | null>(null), [tips, setTips] = useState<Unit | null>(null), [word, setWord] = useState<string | null>(null), [jump, setJump] = useState<Unit | null>(null)
  const here = useRef<HTMLDivElement>(null)
  const next = nodes[at], left = Math.max(0, goal - day.xp)
  const steps = useStore(plan), todo = steps.find((x) => !x.done), open = (n: PathNode) => go(n.kind === 'cards' ? { t: 'deck', list: n.words, id: n.id, step: 'lesson' } : { t: 'node', node: n })
  const doneN = steps.filter((x) => x.done).length
  const begin = (x: (typeof steps)[number]) => {
    const s = get()
    if (x.id === 'cards') { const list = dueAll(s).slice(0, 30); return list.length ? go({ t: 'deck', list, step: 'cards' }) : undefined }
    if (x.id === 'lesson') return open(next)
    if (x.id === 'chars') { const list = newChars(s, 5); return go(list.length ? { t: 'chars', list, mode: 'learn' } : { t: 'chars', list: shuffle(charList).slice(0, 5).map((c) => c.c), mode: 'review' }) }
    if (x.id === 'ears') { const odd = 'odd' in x ? x.odd : 0; return go(odd === 0 ? { t: 'tonerun', mode: 'one' } : odd === 1 ? { t: 'tonerun', mode: 'sound' } : { t: 'speakrun', name: 'Say it out loud', items: shuffle(drills.filter((d) => d.u <= Math.max(6, next.unit)).flatMap((d) => d.lines)).slice(0, 8), step: 'ears' }) }
    go({ t: 'quizrun', plan: { name: 'Picked for you', pool: poolFor('need', 1), skills: MIXED, count: 10, step: 'quiz' } })
  }
  return (
    <div className="path">
      <section className="today">
        <div className="today-top"><div><h1>{!todo ? 'Today is done.' : left === 0 ? 'Goal reached.' : day.xp ? (left <= goal / 2 ? 'Nearly there.' : 'Good start.') : 'Ready when you are.'}</h1>
          <p className="scrawl">{!todo ? 'see you tomorrow!' : left === 0 ? `${steps.length - doneN} more would finish the set` : `${left} points to go today`}</p></div>
          <Ring pct={(doneN / steps.length) * 100} size={96} thick={12}><b><Digits n={doneN} />/{steps.length}</b></Ring></div>
        <ol className="plan-list">{steps.map((x) => <li key={x.id}><button className={x.done ? 'done' : x === todo ? 'now' : ''} onClick={() => begin(x)}><span className="tick">{x.done ? <Mark ok size={30} still /> : <i />}</span><b>{x.name}</b>{x.id === 'lesson' && !x.done && <small>Unit {next.unit}, {next.label.toLowerCase()}</small>}<Icon n="arrow" size={18} /></button></li>)}</ol>
        <Button onClick={() => (todo ? begin(todo) : open(next))}>{todo ? (doneN ? 'Keep going' : 'Start today') : 'One more lesson'}</Button>
        {at > 3 && <button className="later" onClick={() => here.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>Show my place on the path</button>}
      </section>
      {units.map((u) => {
        const own = nodes.map((n, i) => [n, i] as const).filter(([n]) => n.unit === u.n), first = own[0][1], locked = first > at
        return (
          <section key={u.n} className="unit">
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
