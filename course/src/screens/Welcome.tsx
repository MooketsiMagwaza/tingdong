import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { nodes } from '../content'
import { enable } from '../remind'
import { set, useStore } from '../store'
import { Art, Button, spring } from '../ui'
import { phone } from '../phone'
import type { Go } from '../App'

export function Welcome({ go }: { go: Go }) {
  const [step, setStep] = useState(0)
  const slide = { initial: { opacity: 0, x: 60 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -60 }, transition: { type: 'spring', stiffness: 260, damping: 28 } } as const
  const done = () => set({ onboarded: true })
  return (
    <AnimatePresence mode="wait" initial={false}>
      {step === 0 && <motion.section key="a" className="welcome first" {...slide}>
        <div className="scribble tl">慢慢来<br />little by<br />little<i /></div>
        <motion.div className="hero-room" initial={{ y: 40, scale: 0.94 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 15 }}><Art name="hero" className="hero" alt="A reader peeking over a book titled 你好, surrounded by floating Chinese books" /></motion.div>
        <h1>People who<br />speak Chinese <em>started with nǐ hǎo.</em></h1>
        <p>All of HSK 1 and 2: 491 words, 371 characters, every tone. From the 2026 word lists, a little each day.</p>
        <Button onClick={() => setStep(1)}>Let's go</Button>
      </motion.section>}
      {step === 1 && <motion.section key="b" className="welcome plan" {...slide}>
        <h1>Where do you <br />want to begin?</h1>
        <Choices go={go} />
        <Button onClick={() => (phone ? done() : setStep(2))}>Sounds good</Button>
      </motion.section>}
      {step === 2 && <motion.section key="c" className="welcome nudge" {...slide}>
        <Reminders />
        <h2>A little every day<br />beats a lot on Sunday.</h2>
        <p>Get a nudge at 7 in the evening if you haven't studied yet. You can change the time later.</p>
        <Button icon="spark" onClick={async () => { await enable(); done() }}>Turn on reminders</Button>
        <button className="later" onClick={done}>Maybe later</button>
      </motion.section>}
    </AnimatePresence>
  )
}

function Choices({ go }: { go: Go }) {
  const skip = useStore((s) => s.skipTo), goal = useStore((s) => s.goal)
  return <>
    <div className="covers">
      {([[false, '你好', 'From zero', 'Hello, numbers, family', 'orange'], [true, '我会', 'I know some', skip ? `You start at unit ${nodes[skip].unit}` : 'Two minutes finds your place', 'sage']] as const).map(([some, zh, t, d, c]) => (
        <motion.button key={t} className={`cover ${c} ${some === skip > 0 ? 'on' : ''}`} aria-pressed={some === skip > 0} onClick={() => (some ? go({ t: 'place' }) : set({ skipTo: 0 }))} animate={{ rotate: some === skip > 0 ? -3 : 2, y: some === skip > 0 ? -6 : 0 }} transition={spring}>
          <b className="hz" lang="zh-CN">{zh}</b><span>{t}</span><small>{d}</small></motion.button>))}
    </div>
    <h2>A day looks like</h2>
    <div className="goals">
      {[[20, 'Easy', '20 to 30 min'], [40, 'Steady', '35 to 50 min'], [80, 'Keen', 'over an hour']].map(([g, t, d]) => (
        <button key={g} aria-pressed={goal === g} onClick={() => set({ goal: g as number })}><b>{t}</b><span>{d}</span></button>))}
    </div>
    <p className="hint">With reviews, once you’re a few weeks in. The first days are shorter.</p>
  </>
}

function Reminders() {
  const now = new Date()
  return (
    <div className="lock">
      <div className="scribble">Good words<br />good people<i /></div>
      <Art name="desk" className="desk" alt="A stack of Chinese books, a plant and an orange mug" />
      <div className="lock-time"><span>{now.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</span><b>7:00</b></div>
      <div className="toasts">
        {[['lin', 'Lin', 'Your cards are ready to review', 'now'], ['bo', 'Bo', 'One lesson keeps the streak going', '2m']].map(([a, n, t, w], i) => (
          <motion.div className="toast" key={a} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...spring, damping: 20, delay: 0.25 + i * 0.16 }}><Art name={a} /><div><b>{n}</b><span>{t}</span></div><small>{w}</small></motion.div>))}
      </div>
      <div className="faces">{['bo', 'kai', 'lin', 'tao', 'mei', 'an'].map((a, i) => <motion.div key={a} initial={{ scale: 0 }} animate={{ scale: 1, y: [0, 8, -4, 2, 10, 0][i] }} transition={{ ...spring, damping: 14, delay: 0.5 + i * 0.05 }}><Art name={a} /></motion.div>)}</div>
    </div>
  )
}
