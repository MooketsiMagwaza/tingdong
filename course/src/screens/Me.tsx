import { useMemo, useState } from 'react'
import { units, words } from '../content'
import { useOffline } from '../offline'
import { phone } from '../phone'
import { calendarFile, enable, show } from '../remind'
import { DAY, strength } from '../srs'
import { dayKey, exportData, reset, sample, set, streak, useStore } from '../store'
import { Art, Button, Icon, Sheet } from '../ui'
import { LEVELS, WordSheet } from './Words'
import { nodes } from '../content'
import { reached, today } from '../store'
import { Seg } from '../ui'
import type { Go } from '../App'

const WEEKS = 18
export function Me({ go }: { go: Go }) {
  const s = useStore((x) => x), [word, setWord] = useState<string | null>(null), [ask, setAsk] = useState(false)
  const met = Object.keys(s.cards).filter((h) => words[h]).length, days = streak(s), solid = Object.entries(s.cards).filter(([h, c]) => words[h] && strength(c) >= 3).length
  return <div className="page me">
    <div className="me-top"><Art name="lin" className="me-face" /><div><h1>{days ? `${days} day${days === 1 ? '' : 's'} in a row` : 'Your progress'}</h1><p className="scrawl">{met ? `${met} words met, ${solid} sticking` : 'it all starts with one lesson'}</p></div></div>
    <Pace /><button className="game mind-link" onClick={() => go({ t: 'page', page: 'mind' })}><span><b>What you know</b><small>Every word by its chance of being remembered today</small></span><Art name="mind" /></button>
    <Year /><Vocab onPick={setWord} /><ToneMap />
    {!phone && <section className="settings"><h2>Reminders</h2><Remind /></section>}
    <Offline />
    <section className="settings"><h2>Study settings</h2>
      <label className="row"><span>Show pinyin<small>In sentences and word questions</small></span><input type="checkbox" role="switch" checked={s.pinyin} onChange={(e) => set({ pinyin: e.target.checked })} /></label>
      <div className="row"><span>Daily goal</span><div className="seg">{[[20, 'Easy'], [40, 'Steady'], [80, 'Keen'], [160, 'Sprint']].map(([g, t]) => <button key={g} aria-pressed={s.goal === g} onClick={() => set({ goal: g as number })}>{t}</button>)}</div></div>
      <div className="row"><span>Speaking speed</span><Seg label="Speaking speed" value={s.speed} options={[[0.8, 'Slow'], [1, 'Normal'], [1.25, 'Fast']]} onPick={(v) => set({ speed: v })} /></div>
      <label className="row"><span>Hearts<small>Five mistakes end a lesson. Off is faster for learning</small></span><input type="checkbox" role="switch" checked={s.lives} onChange={(e) => set({ lives: e.target.checked, hearts: 5 })} /></label>
      <div className="row"><span>Save a copy of my progress</span><button className="pill" onClick={() => { if (phone) return phone.share(`tingdong-${dayKey()}.json`, exportData()); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' })); a.download = `tingdong-${dayKey()}.json`; a.click() }}>Download</button></div>
      {!sample && <button className="later" onClick={() => setAsk(true)}>Erase progress and start over</button>}</section>
    <Sheet open={ask} onClose={() => setAsk(false)} label="Erase progress"><div className="stack"><h2>Erase everything?</h2><p>Your streak, flashcards, notes and results will be gone for good.</p><Button onClick={() => setAsk(false)} icon={null}>Keep my progress</Button><button className="later" onClick={reset}>Erase it</button></div></Sheet>
    <WordSheet h={word} onClose={() => setWord(null)} />
  </div>
}

function Offline() {
  const { have, all, state } = useOffline()
  if (!all) return null
  const n = Math.floor((have / all) * 100)
  return <section className="settings"><h2>Without internet</h2><p>{have >= all ? 'Everything is on this device. Lessons, sounds and stroke order work anywhere.' : state === 'saving' ? `Saving sounds and stroke order: ${n}%. You can study meanwhile.` : `${n}% of the sounds are on this device. The rest follows when you open the app on a good connection.`}</p>
    {have < all && <div className="offline-bar" role="progressbar" aria-valuenow={n} aria-label="Saved on this device"><i style={{ scale: `${have / all} 1` }} /></div>}</section>
}

/** When the path runs out at the pace of the daily goal, and at the pace of the last two weeks. */
function Pace() {
  const s = useStore((x) => x), left1 = nodes.filter((n) => !s.done[n.id] && nodes.indexOf(n) >= reached(s) && n.unit <= 15).length, left2 = nodes.filter((n) => !s.done[n.id] && nodes.indexOf(n) >= reached(s)).length
  const goal = Math.max(1, Math.round(s.goal / 20)), last = Array.from({ length: 14 }, (_, i) => s.days[dayKey(Date.now() - i * DAY)]?.lessons ?? 0).reduce((a, b) => a + b, 0) / 14, day = today(s).lessons
  const on = (n: number, per: number) => new Date(Date.now() + Math.ceil(n / per) * DAY).toLocaleDateString('en', { day: 'numeric', month: 'long' })
  return <section className="pace"><Art name="run" /><div><h2>{left2 === 0 ? 'The whole path is done.' : left1 ? `HSK 1 by ${on(left1, goal)}` : `HSK 2 by ${on(left2, goal)}`}</h2><p>{left2 === 0 ? 'Now keep it with reviews.' : `At ${goal} lesson${goal > 1 ? 's' : ''} a day${left1 ? `, and HSK 2 by ${on(left2, goal)}` : ''}. ${last > 0 ? `Lately you’ve done ${last.toFixed(1)} a day.` : day ? '' : 'Change the pace under Daily goal.'}`}</p></div></section>
}
const step = (xp: number) => (xp <= 0 ? 0 : xp < 20 ? 1 : xp < 40 ? 2 : xp < 80 ? 3 : 4)
function Year() {
  const days = useStore((s) => s.days), [sel, setSel] = useState(dayKey())
  const cols = useMemo(() => {
    const noon = new Date(); noon.setHours(12, 0, 0, 0)
    const monday = noon.getTime() - ((noon.getDay() + 6) % 7) * DAY
    return Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => monday - (WEEKS - 1 - w) * 7 * DAY + d * DAY))
  }, [])
  const label = (k: string) => new Date(`${k}T12:00`).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })
  const d = days[sel]
  return <section><h2>Study days</h2>
    <div className="heat" style={{ gridTemplateColumns: `22px repeat(${WEEKS}, 1fr)` }}>
      <span />{cols.map((c, i) => { const m = new Date(c[0]).getMonth(), prev = i ? new Date(cols[i - 1][0]).getMonth() : -1; return <small key={i} className="mon">{m !== prev && i < WEEKS - 1 && (i > 0 || new Date(cols[2][0]).getMonth() === m) ? new Date(c[0]).toLocaleDateString('en', { month: 'short' }) : ''}</small> })}
      {[0, 1, 2, 3, 4, 5, 6].flatMap((r) => [<small key={`r${r}`}>{['Mon', '', 'Wed', '', 'Fri', '', 'Sun'][r]}</small>, ...cols.map((c) => { const k = dayKey(c[r]); return c[r] > Date.now() + DAY / 2 ? <i key={k} /> :
        <button key={k} className={`h${step(days[k]?.xp ?? 0)} ${sel === k ? 'sel' : ''}`} onClick={() => setSel(k)} onPointerEnter={(e) => e.pointerType === 'mouse' && setSel(k)} aria-label={`${label(k)}: ${days[k]?.xp ?? 0} points`} /> })])}
    </div>
    <div className="heat-foot"><p aria-live="polite"><b>{label(sel)}</b> {d ? `${d.xp} points, ${d.lessons} lesson${d.lessons === 1 ? '' : 's'}, ${d.cards} cards` : 'No study'}</p><Legend a="0" b="80+ points" /></div></section>
}
const Legend = ({ a, b }: { a: string; b: string }) => <span className="legend">{a}{[0, 1, 2, 3, 4].map((n) => <i key={n} className={`h${n}`} />)}{b}</span>

function Vocab({ onPick }: { onPick: (h: string) => void }) {
  const cards = useStore((s) => s.cards), [lv, setLv] = useState<1 | 2>(1)
  const list = units.filter((u) => u.level === lv), n = list.flatMap((u) => u.words), k = n.filter((h) => cards[h]).length
  return <section><div className="head"><h2>Word memory</h2><div className="seg">{([1, 2] as const).map((l) => <button key={l} aria-pressed={lv === l} onClick={() => setLv(l)}>HSK {l}</button>)}</div></div>
    <p>{k} of {n.length} met. Tap a word to open it.</p>
    <div className="vocab">{list.map((u) => <div key={u.n}><small>{u.title}</small><div>{u.words.map((h) => { const s = strength(cards[h]); return <button key={h} lang="zh-CN" className={`h${s}`} title={`${words[h].p}, ${words[h].g}. ${LEVELS[s]}`} onClick={() => onPick(h)}>{h}</button> })}</div></div>)}</div>
    <Legend a="Not met" b="Solid" /></section>
}

function ToneMap() {
  const t = useStore((s) => s.tones), names = ['1st', '2nd', '3rd', '4th'], total = t.flat().reduce((a, b) => a + b, 0)
  let worst: [number, number, number] | null = null
  t.forEach((r, i) => { const sum = r.reduce((a, b) => a + b, 0); r.forEach((v, j) => { if (i !== j && v >= 2 && (!worst || v / sum > worst[2])) worst = [i, j, v / sum] }) })
  const w = worst as [number, number, number] | null
  return <section><h2>Tone map</h2>{total === 0 ? <p>Play a round of tone training and this shows which tones you mix up.</p> : <>
    <p>{w ? `You hear the ${names[w[0]]} tone as the ${names[w[1]]} ${Math.round(w[2] * 100)}% of the time.` : 'No clear mix-ups yet.'}</p>
    <table className="tones"><caption>What you answered</caption><thead><tr><th>Real tone</th>{names.map((n) => <th key={n}>{n}</th>)}</tr></thead><tbody>{t.map((r, i) => { const sum = r.reduce((a, b) => a + b, 0); return <tr key={i}><th>{names[i]}</th>{r.map((v, j) => { const p = sum ? v / sum : 0; return <td key={j} className={`h${v === 0 ? 0 : p < 0.15 ? 1 : p < 0.4 ? 2 : p < 0.7 ? 3 : 4} ${i === j ? 'diag' : ''}`} title={`${v} of ${sum}`}>{sum ? `${Math.round(p * 100)}%` : ''}</td> })}</tr> })}</tbody></table><p className="hint">The outlined diagonal is where you were right. {total} answers so far.</p></>}</section>
}

function Remind() {
  const r = useStore((s) => s.remind), [msg, setMsg] = useState('')
  const toggle = async (on: boolean) => { if (!on) return set({ remind: { ...r, on } }); setMsg((await enable()) ? '' : 'Notifications are blocked for this site. Allow them in your browser settings, then try again.') }
  return <><label className="row"><span>Daily reminder<small>Only if today's goal isn't met</small></span><input type="checkbox" role="switch" checked={r.on} onChange={(e) => void toggle(e.target.checked)} /></label>
    <label className="row"><span>Time</span><input type="time" value={r.time} onChange={(e) => e.target.value && set((s) => ({ remind: { ...s.remind, time: e.target.value, lastShown: '' } }))} /></label>
    {msg && <p className="err">{msg}</p>}{r.on && <button className="pill" onClick={() => void show()}><Icon n="bell" size={18} /> Send a test</button>}
    <p className="hint">These arrive while the app is open, even in the background. For one that rings when it's closed, add it to your calendar.</p><button className="pill" onClick={() => calendarFile(r.time)}><Icon n="plus" size={18} /> Add to calendar</button></>
}
