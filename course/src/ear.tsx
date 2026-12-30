import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { cue, say, stop } from './audio'
import type { Word } from './content'
import { get, heardTones, useStore } from './store'
import { ADVICE, judge, RATE, saidTones, track, type Heard } from './tone'
import { Art, Icon } from './ui'

/** Tones can be told for words of up to four syllables, where every one is known. */
export const canHear = (w?: Word) => !!w && !w.say && w.t.length > 0 && w.t.length <= 4 && w.t.some((t) => t !== 5) && w.t.length === [...w.h].length
export type Take = { url: string; marks: Heard[] | null }
type Phase = 'idle' | 'wait' | 'rec' | 'think' | 'done' | 'no'

/** Records until the voice stops, then looks at the tones. The recording stays in memory and goes with the page. */
export function useEar(w: Word | undefined, onDone?: (t: Take) => void) {
  const [phase, setPhase] = useState<Phase>('idle'), [take, setTake] = useState<Take | null>(null), [level, setLevel] = useState(0)
  const now = useRef<{ stop: () => void; drop: () => void } | null>(null), alive = useRef(true), last = useRef('')
  const clear = () => { now.current?.drop(); now.current = null; setTake(null); setPhase('idle'); setLevel(0) }
  useEffect(() => { alive.current = true; return () => { alive.current = false; now.current?.drop(); if (last.current) URL.revokeObjectURL(last.current) } }, [])
  useEffect(() => clear, [w?.h])
  const start = async () => {
    if (!w || phase === 'rec' || phase === 'wait') return now.current?.stop()
    stop(); setTake(null); setPhase('wait')
    let on = true; now.current = { stop: () => { on = false }, drop: () => { on = false } }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 } }), off = () => stream.getTracks().forEach((t) => t.stop())
      if (!on || !alive.current) { off(); if (alive.current) setPhase('idle'); return }
      const ctx = new AudioContext(), look = ctx.createAnalyser(), rec = new MediaRecorder(stream), parts: Blob[] = [], buf = new Float32Array(1024)
      look.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(look)
      let keep = true, spoke = 0, quiet = 0, floor = 0.02; const began = performance.now()
      const timer = setInterval(() => {
        look.getFloatTimeDomainData(buf); let e = 0; for (const v of buf) e += v * v; e = Math.sqrt(e / buf.length); setLevel(Math.min(1, e * 9))
        const t = performance.now() - began
        if (t < 250) floor = Math.max(0.008, Math.min(0.03, e * 2.2))
        if (e > floor * 1.6) { spoke = spoke || t; quiet = t }
        if ((spoke && t - quiet > 550 && t - spoke > 350) || t > 4500) finish()
      }, 40)
      const finish = () => { clearInterval(timer); if (rec.state === 'recording') rec.stop() }
      now.current = { stop: finish, drop: () => { keep = false; finish() } }
      rec.ondataavailable = (x) => parts.push(x.data)
      rec.onstop = async () => {
        clearInterval(timer); off(); void ctx.close(); if (!keep || !alive.current) return
        setPhase('think'); setLevel(0)
        const blob = new Blob(parts, { type: rec.mimeType }); if (last.current) URL.revokeObjectURL(last.current); last.current = URL.createObjectURL(blob)
        let marks: Heard[] | null = null
        // Taking a recording apart gives it at the rate that was asked for here.
        try { const x = (await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer())).getChannelData(0), t = track(x); if (spoke) { marks = judge(t, saidTones(w), get().voice); if (marks) heardTones(marks, t) } } catch { /* a recording this browser can't read still plays */ }
        if (!keep || !alive.current) return
        const out = { url: last.current, marks }; setTake(out); setPhase('done'); if (marks) cue(marks.every((m) => m.ok) ? 'right' : 'wrong'); onDone?.(out)
      }
      rec.start(); setPhase('rec')
    } catch { if (alive.current) setPhase('no') }
  }
  const both = async () => { if (!take || !w) return; await say(w.a, w.h); void new Audio(take.url).play() }
  return { phase, take, level, start, clear, both }
}
const NTH = ['', '1st', '2nd', '3rd', '4th', 'light']
const LINE = ['', 'M3 5h22', 'M4 18L24 4', 'M3 5c5 15 17 15 22 0', 'M4 4l20 14', 'M13 11h2']
export const Curve = ({ t }: { t: number }) => <svg width="28" height="22" viewBox="0 0 28 22" fill="none" stroke="currentColor" strokeWidth="3.400" strokeLinecap="round" aria-hidden><path d={LINE[t]} /></svg>
/** What was heard, syllable by syllable, and one thing to try. */
export function Told({ w, take, small }: { w: Word; take: Take; small?: boolean }) {
  const m = take.marks, bad = m?.find((x) => !x.ok), chars = [...w.h], settled = useStore((s) => s.voice.n > 4)
  if (!m) return <div className="told" role="status"><Art name="cat_hm" className="told-art" /><p><b>I couldn’t hear that well enough.</b><br />A bit louder, close to the phone, and hold each tone a little longer.</p></div>
  return <motion.div className="told" role="status" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
    {!small && <Art name={bad ? 'goose_shades' : 'panda_cheer'} className="told-art" />}
    <div><div className="told-row">{m.map((x, i) => <span key={i} className={x.ok ? 'ok' : 'no'}><b lang="zh-CN">{chars[i]}</b><Curve t={x.ok ? x.want : x.got} /><small>{x.want === 5 ? 'light' : x.ok ? `${NTH[x.want]}, good` : `sounded ${NTH[x.got]}`}</small></span>)}</div>
      <p>{bad ? <><b lang="zh-CN">{chars[m.indexOf(bad)]}</b> is {NTH[bad.want]} here. {ADVICE[bad.want]}</> : m.length > 1 ? 'Every tone was there.' : 'That was the right tone.'}</p>{!settled && <small className="hint">Still getting to know your voice, so take this with a pinch of salt.</small>}</div></motion.div>
}
/** A button to speak into, and what came of it. */
export function SayIt({ w }: { w: Word }) {
  const { phase, take, start, both } = useEar(w)
  return <div className="sayit"><div className="shadow"><button className={`pill ${phase === 'rec' ? 'hot' : ''}`} disabled={phase === 'think'} onClick={() => void start()}><Icon n={phase === 'rec' ? 'stop' : 'mic'} size={18} fill={phase === 'rec'} /> {phase === 'rec' ? 'Listening…' : phase === 'think' ? 'One moment' : take ? 'Say it again' : 'Say it, check my tones'}</button>{take && <button className="pill" onClick={() => void both()}><Icon n="play" size={18} /> Hear both</button>}</div>
    {phase === 'no' && <p className="hint">The microphone isn’t available. Allow it in the settings of your phone or browser.</p>}{take && <Told w={w} take={take} />}</div>
}
