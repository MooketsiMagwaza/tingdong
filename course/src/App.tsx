import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { words, type PathNode } from './content'
import { play } from './audio'
import type { Exercise } from './lesson'
import type { Skill } from './mind'
import { bringIn, dueAll, dueChars, get, hearts, sample, streak, useStore, wordOf, type Step } from './store'
import { phone, saved } from './phone'
import { Art, closeTop, Digits, Filters, Icon, spring, useTrap } from './ui'
import { CardsTab, Deck } from './screens/Cards'
import { CharRun, Characters } from './screens/Characters'
import { GrammarPage } from './screens/Grammar'
import { Lesson } from './screens/Lesson'
import { Me } from './screens/Me'
import { Path } from './screens/Path'
import { Practise } from './screens/Practise'
import { QuizRun, QuizSetup } from './screens/Quiz'
import { Welcome } from './screens/Welcome'
import { WordSheet } from './screens/Words'
import type { Say2 } from './screens/Speak'
import type { ToneMode } from './screens/Tones'

/** Screens that open from another one load after the first is on show, so the app starts sooner. */
const loadFirst = () => import('./screens/First')
const First = lazy(() => loadFirst().then((m) => ({ default: m.First })))
const loadFlow = () => import('./screens/Flow')
const Flow = lazy(() => loadFlow().then((m) => ({ default: m.Flow })))
const loadScenes = () => import('./screens/Scenes')
const Scenes = lazy(() => loadScenes().then((m) => ({ default: m.Scenes })))
const loadPairs = () => import('./screens/Pairs')
const Pairs = lazy(() => loadPairs().then((m) => ({ default: m.Pairs })))
const loadPlace = () => import('./screens/Place')
const Place = lazy(() => loadPlace().then((m) => ({ default: m.Place })))
const loadSounds = () => import('./screens/Sounds')
const Sounds = lazy(() => loadSounds().then((m) => ({ default: m.Sounds })))
const loadCulture = () => import('./screens/Culture')
const Culture = lazy(() => loadCulture().then((m) => ({ default: m.Culture })))
const loadDictionary = () => import('./screens/Dictionary')
const Dictionary = lazy(() => loadDictionary().then((m) => ({ default: m.Dictionary })))
const loadLibrary = () => import('./screens/Library')
const Library = lazy(() => loadLibrary().then((m) => ({ default: m.Library })))
const loadSpeak = () => import('./screens/Speak')
const Listen = lazy(() => loadSpeak().then((m) => ({ default: m.Listen })))
const Phrases = lazy(() => loadSpeak().then((m) => ({ default: m.Phrases })))
const Speak = lazy(() => loadSpeak().then((m) => ({ default: m.Speak })))
const SpeakRun = lazy(() => loadSpeak().then((m) => ({ default: m.SpeakRun })))
const loadMind = () => import('./screens/Mind')
const MindPage = lazy(() => loadMind().then((m) => ({ default: m.MindPage })))
const loadMistakes = () => import('./screens/Mistakes')
const Mistakes = lazy(() => loadMistakes().then((m) => ({ default: m.Mistakes })))
const loadStories = () => import('./screens/Stories')
const Stories = lazy(() => loadStories().then((m) => ({ default: m.Stories })))
const loadTests = () => import('./screens/Tests')
const ExamRun = lazy(() => loadTests().then((m) => ({ default: m.ExamRun })))
const Tests = lazy(() => loadTests().then((m) => ({ default: m.Tests })))
const loadTones = () => import('./screens/Tones')
const ToneLab = lazy(() => loadTones().then((m) => ({ default: m.ToneLab })))
const ToneRun = lazy(() => loadTones().then((m) => ({ default: m.ToneRun })))
const loadWatch = () => import('./screens/Watch')
const Watch = lazy(() => loadWatch().then((m) => ({ default: m.Watch })))
const rest = [loadFirst, loadFlow, loadScenes, loadPairs, loadPlace, loadSounds, loadCulture, loadDictionary, loadLibrary, loadSpeak, loadMind, loadMistakes, loadStories, loadTests, loadTones, loadWatch]

type Tab = 'path' | 'chars' | 'cards' | 'practise' | 'me'
export type QuizPlan = { name: string; pool: string[]; skills: Skill[]; count: number; fixed?: Exercise[]; push?: number; step?: Step; level?: 1 | 2 }
export type Page = 'quiz' | 'tones' | 'speak' | 'listen' | 'phrases' | 'stories' | 'grammar' | 'mistakes' | 'mind' | 'library' | 'watch' | 'exams' | 'dictionary' | 'culture' | 'sounds' | 'pairs' | 'flow' | 'scenes'
export type Task = { t: 'node'; node: PathNode } | { t: 'skip'; unit: number } | { t: 'deck'; list: string[]; id?: string; step?: Step } | { t: 'exam'; level: 1 | 2; relaxed: boolean }
  | { t: 'chars'; list: string[]; mode: 'learn' | 'review'; then?: string[] } | { t: 'quizrun'; plan: QuizPlan } | { t: 'tonerun'; mode: ToneMode } | { t: 'speakrun'; name: string; items: Say2[]; step?: Step } | { t: 'page'; page: Page; open?: string } | { t: 'sounds'; at: number } | { t: 'place' } | { t: 'first'; then?: Task }
export type Go = (t: Task) => void
const TABS: [Tab, string][] = [['path', 'Path'], ['chars', 'Characters'], ['cards', 'Cards'], ['practise', 'Practise'], ['me', 'You']]
const PAGES: Page[] = ['quiz', 'tones', 'speak', 'listen', 'phrases', 'stories', 'grammar', 'mistakes', 'mind', 'library', 'watch', 'exams', 'dictionary', 'culture', 'sounds', 'pairs', 'flow', 'scenes']

/** Where the last press happened, so a panel can grow out of the thing that opened it. */
let from: DOMRect | null = null
if (typeof document !== 'undefined') document.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest?.('button, [role=button]'); if (b) from = b.getBoundingClientRect() }, true)
const inset = (r: DOMRect | null) => {
  const w = innerWidth < 760 ? Math.min(460, innerWidth) : innerWidth, left = (innerWidth - w) / 2, h = innerHeight, m = (n: number) => `${Math.max(0, Math.round(n))}px`
  if (!r || r.bottom < 0 || r.top > h) return `inset(${m(h * 0.4)} ${m(w * 0.2)} ${m(h * 0.4)} ${m(w * 0.2)} round 14px)`
  return `inset(${m(r.top)} ${m(left + w - r.right)} ${m(h - r.bottom)} ${m(r.left - left)} round 14px)`
}
const NAMES: Partial<Record<Task['t'], string>> = { node: 'Lesson', skip: 'Test', deck: 'Flashcards', exam: 'Exam', chars: 'Characters', quizrun: 'Quiz', tonerun: 'Tone training', speakrun: 'Speaking', sounds: 'Sounds', place: 'Finding your level' }
const nameOf = (t: Task) => (t.t === 'page' ? t.page[0].toUpperCase() + t.page.slice(1) : NAMES[t.t] ?? 'Practice')
function Panel({ children, name }: { children: ReactNode; name: string }) {
  const ref = useTrap(true)
  const still = useReducedMotion(), start = useRef(inset(from)).current, full = 'inset(0px 0px 0px 0px round 0px)'
  if (still) return <div ref={ref} tabIndex={-1} className="overlay" role="dialog" aria-modal aria-label={name}>{children}</div>
  return <motion.div ref={ref} tabIndex={-1} className="overlay" role="dialog" aria-modal aria-label={name} initial={{ clipPath: start }} animate={{ clipPath: full, transition: { duration: 0.48, ease: [0.2, 0.9, 0.25, 1] } }} exit={{ clipPath: start, opacity: [1, 1, 0], transition: { duration: 0.34, ease: [0.4, 0, 0.2, 1], opacity: { times: [0, 0.8, 1], duration: 0.34 } } }}>
    <motion.div className="overlay-in" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1, transition: { delay: 0.1, duration: 0.3 } }}>{children}</motion.div></motion.div>
}

export function App() {
  const ready = useStore((s) => s.onboarded)
  const [tab, setTab] = useState<Tab>(() => (TABS.find(([t]) => `#${t}` === location.hash)?.[0]) ?? 'path')
  const [stack, setStack] = useState<{ id: number; task: Task }[]>(() => { const p = PAGES.find((x) => `#${x}` === location.hash); return p ? [{ id: 0, task: { t: 'page', page: p } }] : [] })
  const next = useRef(1), due = useStore((s) => dueAll(s).length), dueC = useStore((s) => dueChars(s).length), days = useStore((s) => streak(s)), [, beat] = useState(0)
  const life = useStore((s) => hearts(s)), lives = useStore((s) => s.lives)
  useEffect(() => { const t = setInterval(() => beat((n) => n + 1), 30_000); return () => clearInterval(t) }, [])
  useEffect(() => { const t = setTimeout(() => rest.forEach((f) => void f().catch(() => {})), 1200); return () => clearTimeout(t) }, [])
  useEffect(() => {
    if (!phone) return
    const look = () => { if (!document.hidden) bringIn(saved()) }
    look(); document.addEventListener('visibilitychange', look); addEventListener('focus', look)
    return () => { document.removeEventListener('visibilitychange', look); removeEventListener('focus', look) }
  }, [])
  // The phone's own back button closes what is on top, then goes to the first tab, then leaves the app.
  useEffect(() => { (window as { goBack?: () => boolean }).goBack = () => { if (closeTop()) return true; if (stack.length) { setStack((s) => s.slice(0, -1)); return true } if (tab !== 'path') { setTab('path'); return true } return false } }, [stack.length, tab])
  // Tapping the word of the day on the phone's home screen lands here.
  const [word, setWord] = useState<string | null>(null)
  useEffect(() => { (window as { openWord?: (h: string) => void }).openWord = (h) => { if (!get().onboarded || !words[h]) return; setWord(h); void play(words[h].a) } }, [])
  const top = stack[stack.length - 1]?.task
  useEffect(() => { history.replaceState(null, '', `#${top?.t === 'page' ? top.page : tab}`) }, [tab, top])
  useEffect(() => { document.documentElement.classList.remove('scrolled') }, [tab, top])
  useEffect(() => { scrollTo(0, 0) }, [tab])
  useEffect(() => { document.body.style.overflow = stack.length ? 'hidden' : '' }, [stack.length])
  const go: Go = (task) => setStack((s) => [...s, { id: next.current++, task }])
  const back = () => setStack((s) => s.slice(0, -1))
  const swap: Go = (task) => setStack((s) => [...s.slice(0, -1), { id: next.current++, task }])
  const toCards = () => { const s = get(), list = [...new Set([...dueAll(s), ...Object.keys(s.cards)])].filter((k) => wordOf(k)).slice(0, 10); if (list.length) swap({ t: 'deck', list }); else back() }
  const page = (p: Page, open?: string) => {
    switch (p) {
      case 'quiz': return <QuizSetup go={go} onBack={back} />
      case 'tones': return <ToneLab go={go} onBack={back} />
      case 'speak': return <Speak go={go} onBack={back} />
      case 'phrases': return <Phrases go={go} onBack={back} />
      case 'listen': return <Listen onBack={back} />
      case 'stories': return <Stories open={open} onBack={back} />
      case 'grammar': return <GrammarPage go={go} onBack={back} />
      case 'mistakes': return <Mistakes go={go} onBack={back} />
      case 'mind': return <MindPage go={go} onBack={back} />
      case 'library': return <Library go={go} onBack={back} />
      case 'watch': return <Watch onBack={back} />
      case 'exams': return <Tests go={go} onBack={back} />
      case 'culture': return <Culture onBack={back} />
      case 'sounds': return <Sounds go={go} onBack={back} />
      case 'flow': return <Flow onExit={back} />
      case 'scenes': return <Scenes onBack={back} />
      case 'pairs': return <Pairs onBack={back} />
      case 'dictionary': return <Dictionary onBack={back} />
    }
  }
  const view = (task: Task) => {
    switch (task.t) {
      case 'first': return <First onExit={back} onDone={() => (task.then ? swap(task.then) : back())} />
      case 'node': return <Lesson node={task.node} onExit={back} toCards={toCards} />
      case 'skip': return <Lesson skip={task.unit} onExit={back} toCards={toCards} />
      case 'deck': return <Deck list={task.list} nodeId={task.id} step={task.step} onExit={back} />
      case 'exam': return <ExamRun level={task.level} relaxed={task.relaxed} onExit={back} />
      case 'chars': return <CharRun list={task.list} mode={task.mode} onExit={back} more={task.then?.length ? () => swap({ t: 'chars', list: task.then!, mode: 'learn' }) : undefined} />
      case 'quizrun': return <QuizRun plan={task.plan} onExit={back} again={(plan) => swap({ t: 'quizrun', plan })} />
      case 'tonerun': return <ToneRun mode={task.mode} onExit={back} again={() => swap(task)} />
      case 'speakrun': return <SpeakRun name={task.name} items={task.items} step={task.step} onExit={back} />
      case 'sounds': return <Sounds at={task.at} go={go} onBack={back} />
      case 'place': return <Place onExit={back} />
      case 'page': return page(task.page, task.open)
    }
  }
  const busy = stack.length > 0
  return <>
    <Filters />
    <div className="shell">
      {!ready ? <Welcome go={go} /> : <>
        <header className="top" inert={busy}><button className="logo" onClick={() => setTab('path')}><span lang="zh-CN">听懂</span> Tingdong</button>{sample && <span className="sample">Sample data</span>}
          {phone && <button className="stat live" onClick={() => phone!.captions()}><Icon n="sound" /> Captions</button>}
          <button className="stat find" onClick={() => go({ t: 'page', page: 'dictionary' })} aria-label="Search the dictionary"><Icon n="search" /><em>Search a word</em></button>
          <span className="stat streak" aria-label={`${days} day streak`}><Icon n="flame" fill /> <Digits n={days} /><em>{days === 1 ? 'day in a row' : 'days in a row'}</em></span>{lives && <span className="stat heart" aria-label={`${life} hearts`}><Icon n="heart" fill /> {life}</span>}</header>
        <main key={tab} inert={busy}>{tab === 'path' ? <Path go={go} /> : tab === 'chars' ? <Characters go={go} /> : tab === 'cards' ? <CardsTab go={go} /> : tab === 'practise' ? <Practise go={go} /> : <Me go={go} />}</main>
        <nav className="tabs" inert={busy}>{TABS.map(([t, n]) => { const b = t === 'cards' ? due : t === 'chars' ? dueC : 0; return <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)}>{tab === t && <motion.i layoutId="tab" transition={spring} />}<Icon n={t} size={26} /><span>{n}</span>{b > 0 && <b className="badge">{b > 99 ? '99+' : b}</b>}</button> })}<Art name="cat_listen" className="tabs-art" /></nav>
      </>}
      <AnimatePresence>{stack.map(({ id, task }) => <Panel key={id} name={nameOf(task)}><Suspense fallback={null}>{view(task)}</Suspense></Panel>)}</AnimatePresence>
    </div><WordSheet h={word} onClose={() => setWord(null)} /></>
}
