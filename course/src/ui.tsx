import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { play, say } from './audio'
import type { Word } from './content'
import { set, useStore } from './store'

/** What the phone's back button closes first: the newest of the open sheets, stories and questions. */
const closers: (() => void)[] = []
export function useBack(open: boolean, close: () => void) {
  const now = useRef(close); now.current = close
  useEffect(() => { if (!open) return; const f = () => now.current(); closers.push(f); return () => { closers.splice(closers.indexOf(f), 1) } }, [open])
}
export const closeTop = () => { const f = closers[closers.length - 1]; f?.(); return !!f }

/** Keeps Tab inside a dialog, moves into it when it opens and back to where you were when it closes. */
export function useTrap(open: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null, el = ref.current!
    el.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const all = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]')].filter((x) => x.offsetParent), first = all[0], last = all[all.length - 1], at = document.activeElement
      if (!all.length) return e.preventDefault()
      if (!el.contains(at)) { e.preventDefault(); first.focus() } else if (e.shiftKey && (at === first || at === el)) { e.preventDefault(); last.focus() } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus() }
    }
    el.addEventListener('keydown', key)
    return () => { el.removeEventListener('keydown', key); if (before?.isConnected) before.focus?.({ preventScroll: true }) }
  }, [open])
  return ref
}

const pics = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
export function Art({ name, className = '', alt = '' }: { name: string; className?: string; alt?: string }) {
  return <img className={`art ${className}`} src={pics[`./art/${name}.webp`]} alt={alt} draggable={false} />
}

/** Shared SVG filter that gives flat shapes a slightly uneven, inked edge. */
export const Filters = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
    <filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" /></filter>
    <filter id="edge" x="-3%" y="-10%" width="106%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="2" seed="9" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" /></filter>
  </svg>
)

const paths = {
  arrow: 'M4 12h16M14 6l6 6-6 6', back: 'M20 12H4M10 6l-6 6 6 6', close: 'M6 6l12 12M18 6L6 18', check: 'M4 13l5 6L20 5', spark: 'M5 12l-1 0M8 7L5 3M8 17l-3 4M13 5l2-4M13 19l2 4',
  play: 'M8 5l11 7-11 7Z', sound: 'M4 9v6h4l5 4V5L8 9ZM16 9c1.500 2 1.500 4 0 6M19 6c3 4 3 8 0 12', slow: 'M3 16c2-8 12-9 14-1h3c2-3 0-6-2-5M5 16l-1 3M14 16l1 3M3 16h15M8 11l2 4M12 10v5',
  chars: 'M5 4h14M12 4v4M4 9h16M7 13h10M12 13v7l-3-1M5 20l3-4M19 20l-3-4', practise: 'M12 3l2.500 6 6.500.500-5 4 1.500 6.500L12 16.500 6.500 20 8 13.500l-5-4 6.500-.500Z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5', brush: 'M20 3L10 13M8 14c-3 0-2 4-5 5 4 2 8 1 8-2 0-2-1-3-3-3Z', again: 'M5 12a7 7 0 1 1 2 5M5 21v-4h4', pause: 'M8 5v14M16 5v14', skip: 'M6 5l9 7-9 7ZM18 5v14', link: 'M10 5H5v14h14v-5M13 4h7v7M20 4l-9 9',
  path: 'M5 4h9l3 3v13H5ZM14 4v3h3M8 11h6M8 15h4', cards: 'M8 4l12 3-3 13L5 17ZM4 7l-1 9', watch: 'M3 6h18v12H3ZM10 9l5 3-5 3Z', test: 'M5 3h14v18H5ZM8 8l1.500 1.500L12 7M8 14l1.500 1.500L12 13M14 9h2M14 15h2', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1-5 4-7 8-7s7 2 8 7',
  heart: 'M12 20C4 14 3 9 5 6s6-2 7 1c1-3 5-4 7-1s1 8-7 14Z', flame: 'M12 21c-5 0-7-4-6-8 1-3 3-3 3-7 4 2 4 5 4 6 1-1 1.500-2 1.500-3 3 3 4 12-2.500 12Z', lock: 'M6 11h12v9H6ZM8 11V8c0-5 8-5 8 0v3', mic: 'M9 4h6v9H9ZM5 11c0 9 14 9 14 0M12 18v3', stop: 'M7 7h10v10H7Z', bell: 'M6 17c2-3 0-9 6-10 6 1 4 7 6 10ZM10 20h4M12 7V4', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', plus: 'M12 5v14M5 12h14', up: 'M6 13l6-6 6 6M6 19l6-6 6 6', tune: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
}
export const Icon = ({ n, size = 22, fill = false }: { n: keyof typeof paths; size?: number; fill?: boolean }) => (
  <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={paths[n]} /></svg>
)

export const spring = { type: 'spring', stiffness: 420, damping: 26 } as const

export function Button({ children, onClick, tone = 'ink', icon = 'arrow', disabled, className = '' }: { children: ReactNode; onClick?: () => void; tone?: 'ink' | 'orange' | 'amber' | 'paper'; icon?: keyof typeof paths | null; disabled?: boolean; className?: string }) {
  return (
    <motion.button className={`btn ${tone} ${className}`} onClick={onClick} disabled={disabled} whileTap={{ scale: 0.965, rotate: -0.4 }} transition={spring}>
      <span>{children}</span>{icon && <Icon n={icon} size={24} />}
    </motion.button>
  )
}

/** `text` is read by the device when there is no clip. */
export function Say({ a, small, label = 'Play', text }: { a: string | string[]; small?: boolean; label?: string; text?: string }) {
  const go = (rate = 1) => void (!a.length && text ? say('', text, rate) : play(a, rate))
  return (
    <span className={`say ${small ? 'small' : ''}`}>
      <motion.button className="say-main" whileTap={{ scale: 0.88 }} transition={spring} onClick={(e) => { e.stopPropagation(); go() }} aria-label={label}><Icon n="sound" size={small ? 18 : 26} /></motion.button>
      <motion.button className="say-slow" whileTap={{ scale: 0.88 }} transition={spring} onClick={(e) => { e.stopPropagation(); go(0.65) }} aria-label={`${label} slowly`}>slow</motion.button>
    </span>
  )
}

/** Chinese sentence with pinyin above each word, when pinyin is on. */
export function Ruby({ s, gap, bare, onWord }: { s: { t: string[]; p: string[] }; gap?: number; bare?: boolean; onWord?: (h: string) => void }) {
  const on = useStore((x) => x.pinyin) && !bare, fade = useStore((x) => x.fade), know = useStore((x) => x.know), [all, setAll] = useState(false)
  useEffect(() => setAll(false), [s])
  /** A word read right four times, and not missed lately, stands without its pinyin. */
  const known = (t: string) => fade && !all && (know[t]?.ok ?? 0) >= 4 && know[t].run >= 2
  return (
    <p className="ruby" lang="zh-CN" onClick={onWord || !on ? undefined : () => setAll(!all)}>
      {s.t.map((t, i) => /[，。？！、]/.test(t) ? null :
        <span key={i} className={`${i === gap ? 'blank' : ''} ${onWord ? 'tap' : ''}`} {...(onWord ? { role: 'button', tabIndex: 0, onClick: () => onWord(t), onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && onWord(t) } : {})}>{on && <small>{i === gap || known(t) ? '\u00a0' : s.p[i]}</small>}<span data-mark={/[，。？！、]/.test(s.t[i + 1] ?? '') ? s.t[i + 1] : undefined}>{i === gap ? '\u3000' : t}</span></span>)}
    </p>
  )
}

export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  const ref = useTrap(open), close = useRef(onClose); close.current = onClose
  useBack(open, onClose)
  useEffect(() => { if (!open) return; const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current(); addEventListener('keydown', key); return () => removeEventListener('keydown', key) }, [open])
  return (
    <AnimatePresence>
      {open && <>
        <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
        <motion.div ref={ref} tabIndex={-1} className="sheet" role="dialog" aria-modal aria-label={label} initial={{ y: '105%' }} animate={{ y: 0 }} exit={{ y: '105%' }} transition={{ type: 'spring', stiffness: 340, damping: 32 }}>
          <button className="x" onClick={onClose} aria-label="Close"><Icon n="close" /></button>{children}
        </motion.div>
      </>}
    </AnimatePresence>
  )
}

/** Asks before leaving something that would start over. Returns what the close button should do, and the question. */
export function useLeave(busy: boolean, onExit: () => void, what: string) {
  const [ask, setAsk] = useState(false), go = () => (busy ? setAsk(true) : onExit())
  useBack(true, go)
  return [go, <Sheet key="leave" open={ask} onClose={() => setAsk(false)} label="Leave?"><div className="stack"><h2>Leave now?</h2><p>{what}</p><Button icon={null} onClick={() => setAsk(false)}>Keep going</Button><button className="later" onClick={onExit}>Leave</button></div></Sheet>] as const
}

/** Pinyin and speed, within reach of a question. */
export function Tune() {
  const [open, setOpen] = useState(false), s = useStore((x) => x)
  return <><button className="tune" onClick={() => setOpen(true)} aria-label="Pinyin and speed"><Icon n="tune" size={24} /></button>
    <Sheet open={open} onClose={() => setOpen(false)} label="Pinyin and speed"><div className="stack"><h2>While you study</h2><PinyinRows />
      <div className="row"><span>Speaking speed</span><Seg label="Speaking speed" value={s.speed} options={[[0.8, 'Slow'], [1, 'Normal'], [1.25, 'Fast']]} onPick={(v) => set({ speed: v })} /></div></div></Sheet></>
}
export function PinyinRows() {
  const s = useStore((x) => x)
  return <><label className="row"><span>Show pinyin<small>In sentences and word questions</small></span><input type="checkbox" role="switch" checked={s.pinyin} onChange={(e) => set({ pinyin: e.target.checked })} /></label>
    {s.pinyin && <label className="row"><span>Let it fade<small>Words you read right lose their pinyin. Tap a sentence to see it again</small></span><input type="checkbox" role="switch" checked={s.fade} onChange={(e) => set({ fade: e.target.checked })} /></label>}</>
}

/** Record yourself and compare with the bundled voice. Nothing leaves the device. */
export function Shadow({ a }: { a: string }) {
  const [st, setSt] = useState<'idle' | 'rec' | 'ready' | 'no'>('idle')
  const rec = useRef<MediaRecorder | null>(null), url = useRef('')
  useEffect(() => () => { rec.current?.state === 'recording' && rec.current.stop(); url.current && URL.revokeObjectURL(url.current) }, [])
  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), parts: Blob[] = []
      const r = (rec.current = new MediaRecorder(stream))
      r.ondataavailable = (e) => parts.push(e.data)
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); url.current && URL.revokeObjectURL(url.current); url.current = URL.createObjectURL(new Blob(parts, { type: r.mimeType })); setSt('ready') }
      r.start(); setSt('rec'); setTimeout(() => r.state === 'recording' && r.stop(), 6000)
    } catch { setSt('no') }
  }
  const compare = async () => { await play(a); void new Audio(url.current).play() }
  return (
    <div className="shadow">
      {st === 'rec' ? <button className="pill hot" onClick={() => rec.current?.stop()}><Icon n="stop" size={18} fill /> Stop recording</button>
        : <button className="pill" onClick={start}><Icon n="mic" size={18} /> {st === 'ready' ? 'Record again' : 'Record yourself'}</button>}
      {st === 'ready' && <button className="pill" onClick={compare}><Icon n="play" size={18} /> Hear both</button>}
      {st === 'no' && <span className="hint">The microphone isn't available. Allow it in your browser settings, and open the app over https or on this computer.</span>}
    </div>
  )
}

const TONE = ['', 'high, level', 'rising', 'low', 'falling', 'light']
export function ToneMarks({ w }: { w: Word }) {
  const d = ['', 'M3 5h22', 'M4 18L24 4', 'M3 6c5 14 13 14 21 0', 'M4 4l20 14', 'M13 11h2']
  return <span className="tonemarks">{w.t.map((t, i) => <span key={i}><svg width="28" height="22" viewBox="0 0 28 22" fill="none" stroke="currentColor" strokeWidth="3.400" strokeLinecap="round"><path d={d[t]} /></svg>{TONE[t]}</span>)}</span>
}

export const tilt = (i: number): CSSProperties => ({ rotate: `${[-2.4, 1.8, -1.2, 2.6, -1.8, 1.2][i % 6]}deg` })

/** The mark after every answer: a ring draws itself, then the tick or the cross. Green is right, red is not yet. */
export function Mark({ ok, size = 52, still = false }: { ok: boolean; size?: number; still?: boolean }) {
  const line = (delay: number, duration: number) => ({ initial: still ? false as const : { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { pathLength: { delay, duration, ease: [0.3, 0, 0.2, 1] as const }, opacity: { delay, duration: 0.01 } } })
  return <motion.svg className={`mark ${ok ? 'ok' : 'no'}`} width={size} height={size} viewBox="0 0 52 52" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={ok ? 'Right' : 'Wrong'}
    initial={still ? false : { scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 15 }}>
    <motion.circle cx="26" cy="26" r="22" transform="rotate(-90 26 26)" {...line(0, 0.34)} />
    {ok ? <motion.path d="M16 27l7 7 14-16" {...line(0.24, 0.2)} /> : <><motion.path d="M18 18l16 16" {...line(0.24, 0.12)} /><motion.path d="M34 18L18 34" {...line(0.36, 0.12)} /></>}
  </motion.svg>
}

/** Figures that roll into place, one column per digit. */
export function Digits({ n, suffix = '' }: { n: number; suffix?: string }) {
  const [at, setAt] = useState(0)
  useEffect(() => { const t = setTimeout(() => setAt(n), 60); return () => clearTimeout(t) }, [n])
  return <span className="digits" role="text" aria-label={`${n}${suffix}`}>{[...String(at).padStart(String(n).length, '0')].map((d, i, a) => <span key={a.length - i} aria-hidden><u>{[...String(n).padStart(a.length, '0')][i]}</u><i style={{ transform: `translateY(${-Number(d) * 10}%)` }}>{'0123456789'.split('').map((x) => <b key={x}>{x}</b>)}</i></span>)}<em aria-hidden>{suffix}</em></span>
}

/** A score as a ring that fills to the mark. */
export function Ring({ pct, size = 190, children, thick = 13 }: { pct: number; size?: number; children?: ReactNode; thick?: number }) {
  const r = 50 - thick / 2
  return <div className="ring" style={{ width: size, height: size }}><svg viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r={r} strokeWidth={thick} />
    {pct > 0 && <motion.circle className={pct >= 70 ? 'good' : 'mid'} cx="50" cy="50" r={r} strokeWidth={thick} strokeLinecap="round" transform="rotate(-90 50 50)" initial={{ pathLength: 0 }} animate={{ pathLength: Math.min(1, pct / 100) }} transition={{ duration: 1.1, ease: [0.2, 0.9, 0.25, 1], delay: 0.1 }} />}</svg><div>{children}</div></div>
}

export const Meter = ({ v, label }: { v: number; label?: string }) => <div className="meter" role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemax={100} aria-label={label}><motion.i initial={{ width: 0 }} animate={{ width: `${Math.min(100, v * 100)}%` }} transition={{ type: 'spring', stiffness: 110, damping: 20 }} /></div>

/** A page that opened out of a button, with its own way back. */
export function Sub({ title, zh, art, note, onBack, children, tone }: { title: string; zh?: string; art?: string; note?: ReactNode; onBack: () => void; children: ReactNode; tone?: string }) {
  return <div className="sub"><header className={`sub-top ${tone ?? 'amber'} ${art ? 'has-art' : ''}`}><button className="x left" onClick={onBack} aria-label="Back"><Icon n="back" /></button>
    <div><h1>{title}</h1>{zh && <b className="hz" lang="zh-CN">{zh}</b>}{note && <p>{note}</p>}</div>{art && <Art name={art} className="sub-art" />}</header><div className="page">{children}</div></div>
}

export function Seg<T extends string | number>({ value, options, onPick, label }: { value: T; options: [T, string][]; onPick: (v: T) => void; label: string }) {
  const id = useId()
  return <div className="seg" role="group" aria-label={label}>{options.map(([v, t]) => <button key={v} aria-pressed={v === value} onClick={() => onPick(v)}>{v === value && <motion.i layoutId={id} transition={spring} />}<span>{t}</span></button>)}</div>
}
