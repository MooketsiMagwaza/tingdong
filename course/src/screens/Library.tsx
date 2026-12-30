import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { play, stop } from '../audio'
import { words } from '../content'
import { books, chars, footage, type Book, type Footage } from '../more'
import { addXp, set, useStore } from '../store'
import { Button, Icon, Mark, Meter, Sub, tilt } from '../ui'
import { clock } from '../videos'
import { WordSheet } from './Words'
import type { Go } from '../App'

/** Longest course word first, so 火车站 isn't read as 火 车 站. */
export function split(text: string): string[] {
  const out: string[] = []
  for (let i = 0; i < text.length;) { let n = 4; while (n > 1 && !words[text.slice(i, i + n)]) n--; out.push(text.slice(i, i + n)); i += n }
  return out
}
const isHan = (c: string) => /[\u4e00-\u9fff]/.test(c)
/** Real text: words from the course are tappable, and the ones you've met stand out. */
export function Text({ zh, onWord }: { zh: string; onWord: (h: string) => void }) {
  const cards = useStore((s) => s.cards)
  return <p className="real" lang="zh-CN">{split(zh).map((t, i) => (words[t] ? <button key={i} className={cards[t] ? 'met' : ''} onClick={() => onWord(t)}>{t}</button> : <span key={i}>{t}</span>))}</p>
}
const TEXTBOOKS = [
  { t: 'Learning Chinese: A Foundation Course in Mandarin', by: 'Julian Wheatley, MIT OpenCourseWare', d: 'Two years of university Chinese in one book. Long, careful explanations.', l: 'CC BY-NC-SA 4.0', u: 'https://ocw.mit.edu/courses/res-21g-003-learning-chinese-a-foundation-course-in-mandarin-spring-2011/' },
  { t: 'Elementary Chinese I', by: 'Wenying Zhou, Michigan State University', d: 'A first-semester course with dialogues and exercises.', l: 'CC BY-NC 4.0', u: 'https://openbooks.lib.msu.edu/chs101/' },
  { t: 'Let’s Speak Chinese!', by: 'SUNY Geneseo, Milne Publishing', d: 'Speaking first, built around everyday situations.', l: 'CC BY-NC-SA 4.0', u: 'https://milnepublishing.geneseo.edu/letsspeakchinese/' },
  { t: 'Chinese (Mandarin)', by: 'Wikibooks', d: 'Free lessons anyone can improve, good for looking up pinyin.', l: 'CC BY-SA 4.0', u: 'https://en.wikibooks.org/wiki/Chinese_(Mandarin)' },
]
export function Library({ onBack }: { go: Go; onBack: () => void }) {
  const [book, setBook] = useState<Book | null>(null), [clip, setClip] = useState<Footage | null>(null), heard = useStore((s) => s.heard)
  if (book) return <BookRun book={book} onBack={() => setBook(null)} />
  if (clip) return <Clip f={clip} onBack={() => setClip(null)} />
  return <Sub title="Library" art="search" note="Made for Chinese readers and viewers, and free to share. Expect to miss things. That’s the point." onBack={onBack}>
    <h2>Picture books</h2><p>Read aloud by volunteers.</p><div className="shelf">{books.map((b, i) => <motion.button key={b.id} style={tilt(i)} whileTap={{ scale: 0.95 }} onClick={() => setBook(b)}><img src={`${import.meta.env.BASE_URL}library/${b.id}/01.jpg`} alt="" loading="lazy" /><b lang="zh-CN">{b.zh}</b><small>{b.en}</small>{heard.includes(`b${b.id}`) && <Mark ok size={28} still />}</motion.button>)}</div>
    <News />
    <h2>Streets, trains and noodles</h2><p>Real places, real background Chinese. Read the signs.</p><div className="clips">{footage.map((f, i) => <motion.button key={f.id} className="clip" whileTap={{ scale: 0.97 }} onClick={() => setClip(f)}><span className="thumb" style={tilt(i)}><img src={f.pic} alt="" loading="lazy" /><i><Icon n="play" fill size={20} /></i></span><span><b>{f.title}</b><small>{f.by}, {clock(f.s)}</small></span></motion.button>)}</div>
    <h2>Open textbooks</h2><ul className="texts">{TEXTBOOKS.map((x) => <li key={x.u}><a href={x.u} target="_blank" rel="noreferrer"><b>{x.t}</b><Icon n="link" size={18} /><span>{x.by}</span><p>{x.d}</p><small>{x.l}</small></a></li>)}</ul>
    <h2>Where it all comes from</h2><p className="hint credits">Example sentences marked with a number: Tatoeba, CC BY 2.0 FR. Recorded syllables and words: Audio-CMN by Chen Wang, Yue Tan, Nicolas Vion and Hugo Lopez, CC BY-SA 4.0. Picture books: African Storybook and the Global African Storybook Project, CC BY. News: Chinese Wikipedia, CC BY-SA 4.0. Footage: Wikimedia Commons, CC BY 3.0. Stroke data: Make Me a Hanzi, Arphic Public License. How often words are said: FrequencyWords by Hermit Dave, CC BY-SA 4.0. The other voices are made by a computer, with Kokoro, Apache 2.0.</p>
  </Sub>
}

type Item = { zh: string; url: string }
const KEEP = 'manman:news'
async function fetchNews(): Promise<Item[]> {
  const r = await fetch('https://zh.wikipedia.org/w/api.php?action=parse&page=Template:Itn&variant=zh-cn&prop=text&format=json&formatversion=2&origin=*')
  const doc = new DOMParser().parseFromString((await r.json()).parse.text, 'text/html')
  doc.querySelectorAll('style, .noprint, sup').forEach((x) => x.remove())
  return [...doc.querySelectorAll('li')].map((li) => ({ zh: (li.textContent ?? '').replace(/\s+/g, '').replace(/[（(]图[）)]/g, ''), url: 'https://zh.wikipedia.org' + (li.querySelector('b a, a')?.getAttribute('href') ?? '/') })).filter((x) => x.zh.length > 14 && /。$/.test(x.zh)).slice(0, 6)
}
function News() {
  const [list, setList] = useState<Item[]>(() => { try { return JSON.parse(localStorage.getItem(KEEP) ?? '[]') } catch { return [] } }), [state, setState] = useState<'load' | 'ok' | 'off'>('load'), [word, setWord] = useState<string | null>(null), cards = useStore((s) => s.cards)
  useEffect(() => { let live = true; fetchNews().then((l) => { if (!live) return; if (!l.length) return setState('off'); setList(l); setState('ok'); try { localStorage.setItem(KEEP, JSON.stringify(l)) } catch { /* keep the page's copy */ } }, () => live && setState('off')); return () => { live = false } }, [])
  const share = (zh: string) => { const t = split(zh), han = (x: string) => [...x].filter(isHan).length, all = t.reduce((a, x) => a + han(x), 0); return all ? t.reduce((a, x) => a + (cards[x] ? han(x) : 0), 0) / all : 0 }
  return <><h2>Today’s news</h2><p>{list.length ? 'Underlined words are ones you’ve met. Watch the share grow.' : state === 'load' ? 'Fetching the headlines…' : 'You need to be online for the news.'}</p>
    <ul className="news">{list.map((x) => { const p = Math.round(share(x.zh) * 100); return <li key={x.zh}><Text zh={x.zh} onWord={setWord} /><div><Meter v={p / 100} label="Words you know" /><small>{p}% yours</small><a href={x.url} target="_blank" rel="noreferrer" aria-label="Read the article"><Icon n="link" size={18} /></a></div></li> })}</ul>
    {list.length > 0 && state === 'off' && <p className="hint">These are from the last time you were online.</p>}<WordSheet h={word} onClose={() => setWord(null)} /></>
}
function BookRun({ book, onBack }: { book: Book; onBack: () => void }) {
  const [i, setI] = useState(0), [en, setEn] = useState(false), [word, setWord] = useState<string | null>(null), page = i === 0 ? { zh: book.zh, en: book.en, n: 1 } : book.pages[i - 1], pad = String(page.n).padStart(2, '0'), src = `library/${book.id}/${pad}`, last = i === book.pages.length
  useEffect(() => { setEn(false); const t = setTimeout(() => void play(src), 350); return () => clearTimeout(t) }, [i]); useEffect(() => () => stop(), [])
  const known = useMemo(() => [...page.zh].filter((c) => chars[c]).length / Math.max(1, [...page.zh].filter(isHan).length), [page])
  const next = () => { if (!last) return setI(i + 1); set((s) => ({ heard: [...new Set([...s.heard, `b${book.id}`])] })); addXp(8); onBack() }
  return <div className="full lesson"><header className="lesson-top"><button onClick={onBack} aria-label="Close the book"><Icon n="back" size={26} /></button><Meter v={i / book.pages.length} label="Progress" /></header>
    <motion.div key={i} className="stage-area" initial={{ rotateY: 18, opacity: 0, x: 40 }} animate={{ rotateY: 0, opacity: 1, x: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 24 }}><img className="book-pic" src={`${import.meta.env.BASE_URL}${src}.jpg`} alt="" />
      <Text zh={page.zh} onWord={setWord} /><div className="pair mid-row"><button className="pill" onClick={() => void play(src)}><Icon n="sound" size={18} /> Again</button><button className="pill" onClick={() => void play(src, 0.75)}>Slower</button><button className="pill" onClick={() => setEn(!en)}>{en ? 'Hide English' : 'English'}</button></div>{en && <p className="center">{page.en}</p>}{!i && <p className="hint center">Text {book.text}. Pictures {book.art}. Translation {book.tr}. CC BY.</p>}
      {known < 0.6 && i > 0 && <p className="hint center">Plenty of new characters here. Follow the voice and the picture.</p>}</motion.div>
    <div className="pair">{i > 0 && <button className="pill" onClick={() => setI(i - 1)}><Icon n="back" size={18} /> Back</button>}<Button onClick={next}>{last ? 'The end' : 'Turn the page'}</Button></div><WordSheet h={word} onClose={() => setWord(null)} /></div>
}
function Clip({ f, onBack }: { f: Footage; onBack: () => void }) {
  const [bad, setBad] = useState(false), [word, setWord] = useState<string | null>(null)
  return <div className="page viewer clip-page"><button className="back" onClick={onBack}><Icon n="back" /> Library</button><div className="player"><video src={f.src} poster={f.pic} controls playsInline preload="metadata" onError={() => setBad(true)} /></div>{bad && <p className="err">This clip couldn’t load. Check that you’re online.</p>}
    <h1>{f.title}</h1><p className="by">Filmed by {f.by}. CC BY 3.0, <a href={f.page} target="_blank" rel="noreferrer">Wikimedia Commons</a></p>
    <section><h2>Look and listen for</h2><div className="chips">{f.words.map((h) => <button key={h} className="chip" onClick={() => setWord(h)}><b lang="zh-CN">{h}</b>{words[h].g.split(/[;,]/)[0]}</button>)}</div><p>Watch once without stopping. Then watch again and say what you see: 这是…, 我看见…, 有很多….</p></section><WordSheet h={word} onClose={() => setWord(null)} /></div>
}
