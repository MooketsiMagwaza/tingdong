import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { nodes, units, words } from '../content'
import { forecast, recall } from '../mind'
import { MIXED } from '../quiz'
import { knowsTones, reached, useStore } from '../store'
import { Art, Button, Digits, Icon, Seg, Sub } from '../ui'
import { pairsOf } from './Mistakes'
import { WordSheet } from './Words'
import type { Go } from '../App'

/** With fewer words met than this, a mark would only say how well guessing does. */
const ENOUGH = 20
const W = 340, H = 230, L = 30, B = 22
/** Every word as a dot: further up means likelier to be recalled today. Tap one, or drag across, to read it. */
export function MindPage({ go, onBack }: { go: Go; onBack: () => void }) {
  const s = useStore((x) => x), [lv, setLv] = useState<1 | 2>(1), [sel, setSel] = useState<string | null>(null), [open, setOpen] = useState<string | null>(null), now = useMemo(() => Date.now(), [])
  const us = units.filter((u) => u.level === lv), all = us.flatMap((u) => u.words)
  const step = (W - L - 6) / us.length
  const dots = us.flatMap((u, i) => u.words.map((h, k) => { const p = recall(s, h, now), met = !!(s.know[h] || s.cards[h]); return { h, p, met, x: L + step * (i + 0.5) + (((k * 7) % 11) / 11 - 0.45) * step * 0.7, y: (H - B) * (1 - p) + 6 * p } }))
  const met = dots.filter((d) => d.met), exam = Math.round(forecast(s, all, now) * 100), weak = [...met].sort((a, b) => a.p - b.p), edge = met.filter((d) => d.p >= 0.4 && d.p < 0.75), cur = dots.find((d) => d.h === sel), pairs = pairsOf(s.mix)
  const near = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H; let best = dots[0], d = 1e9; for (const o of dots) { const q = (o.x - x) ** 2 + (o.y - y) ** 2; if (q < d) { d = q; best = o } } if (d < 500) setSel(best.h) }
  return <Sub title="What you know" art="mind" note="The app’s best guess at what you’d remember today, from every answer you’ve given." onBack={onBack}>
    <Seg label="Level" value={lv} options={[[1, 'HSK 1'], [2, 'HSK 2']]} onPick={(v) => { setLv(v); setSel(null) }} />
    <div className="facts"><div><b><Digits n={met.filter((d) => d.p >= 0.75).length} /></b><small>words you’d know today, of {all.length}</small></div>{met.length >= ENOUGH ? <div><b><Digits n={exam} suffix="%" /></b><small>likely mark on a multiple-choice test of them all</small></div> : <div><b>–</b><small>a likely test mark shows after {ENOUGH} words of this level. You’ve met {met.length}.</small></div>}</div>
    {!met.length ? <div className="empty"><Art name="cat_hm" /><p><b>Nothing to show yet, and that’s fine.</b><br />Finish your first lesson and every word you meet appears here, rising as you get to know it.</p><Button onClick={() => go(knowsTones(s) ? { t: 'node', node: nodes[reached(s)] } : { t: 'first', then: { t: 'node', node: nodes[reached(s)] } })}>Start a lesson</Button></div> : <><figure className="cloud"><figcaption>Chance of remembering each word today</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Each of ${all.length} words by its chance of being remembered. ${met.filter((d) => d.p >= 0.75).length} are above 75%.`} onPointerDown={near} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && near(e)}>
        {[1, 0.75, 0.5, 0.25, 0].map((p) => <g key={p}><line x1={L} x2={W} y1={(H - B) * (1 - p) + 6 * p} y2={(H - B) * (1 - p) + 6 * p} /><text x={L - 5} y={(H - B) * (1 - p) + 6 * p + 3.5} textAnchor="end">{p * 100}%</text></g>)}
        {us.map((u, i) => (i % 2 === 0 || us.length < 12) && <text key={u.n} x={L + step * (i + 0.5)} y={H - 5} textAnchor="middle">{u.n}</text>)}
        {dots.filter((d) => !d.met).map((d) => <circle key={d.h} className="unmet" cx={d.x} cy={d.y} r="2.2" />)}
        {met.map((d, i) => <motion.circle key={d.h} className={s.slips[d.h] ? 'slip' : 'met'} cx={d.x} r="4" initial={{ cy: H - B, opacity: 0 }} animate={{ cy: d.y, opacity: 1 }} transition={{ delay: Math.min(0.5, i * 0.003), type: 'spring', stiffness: 90, damping: 15 }} />)}
        {cur && <circle className="cur" cx={cur.x} cy={cur.y} r="8" />}</svg>
      <div className="key"><span><i className="met" />Met</span><span><i className="slip" />On your mistakes list</span><span><i className="unmet" />Not met yet</span><span>Units along the bottom</span></div></figure>
    <button className="cloud-read" disabled={!cur} onClick={() => cur && setOpen(cur.h)}>{cur ? <><b lang="zh-CN">{cur.h}</b><span>{words[cur.h].p}, {words[cur.h].g}</span><em>{Math.round(cur.p * 100)}%</em><Icon n="arrow" size={18} /></> : <span>Tap a dot to see the word</span>}</button>
    </>}
    {edge.length >= 4 && <><h2>Best to practise now</h2><p>{edge.length} words are on the edge: nearly yours, nearly lost. Practice pays off most here.</p><Button onClick={() => go({ t: 'quizrun', plan: { name: 'On the edge', pool: edge.map((d) => d.h), skills: MIXED, count: 15, step: 'quiz' } })}>Fifteen on the edge</Button></>}
    {weak.length > 0 && <><h2>Weakest words</h2><ul className="weak">{weak.slice(0, 10).map((d) => <li key={d.h}><button onClick={() => setOpen(d.h)}><b lang="zh-CN">{d.h}</b><span>{words[d.h].g.split(/[;,]/)[0]}</span><i><motion.i initial={{ width: 0 }} animate={{ width: `${d.p * 100}%` }} /></i><em>{Math.round(d.p * 100)}%</em></button></li>)}</ul></>}
    {pairs.length > 0 && <><h2>What gets mixed up</h2><Web pairs={pairs.slice(0, 9)} onPick={setOpen} /></>}
    <WordSheet h={open} onClose={() => setOpen(null)} /></Sub>
}
/** Words you've mixed up, joined by lines that thicken with every mix-up. */
function Web({ pairs, onPick }: { pairs: [string, string, number][]; onPick: (h: string) => void }) {
  const list = [...new Set(pairs.flatMap(([a, b]) => [a, b]))], pos: Record<string, [number, number]> = {}
  // Pairs sit side by side; a word in several pairs keeps its first place.
  pairs.forEach(([a, b], i) => { const col = i % 2, y = 30 + Math.floor(i / 2) * 62; pos[a] ??= [42 + col * 170, y]; pos[b] ??= [128 + col * 170, y + (i % 3 ? 8 : -6)] })
  const h = Math.max(...Object.values(pos).map(([, y]) => y)) + 34
  return <svg className="web" viewBox={`0 0 340 ${h}`} role="group" aria-label="Words you mix up">{pairs.map(([a, b, n], i) => <g key={a + b}><motion.line x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} strokeWidth={1.5 + Math.min(7, n * 1.4)} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: i * 0.05, duration: 0.4 }} /></g>)}
    {list.map((w) => <g key={w} role="button" tabIndex={0} aria-label={`${w}, ${words[w].g}`} onClick={() => onPick(w)} onKeyDown={(e) => e.key === 'Enter' && onPick(w)}><rect x={pos[w][0] - 11 - w.length * 9} y={pos[w][1] - 19} width={22 + w.length * 18} height="38" rx="8" /><text x={pos[w][0]} y={pos[w][1] + 7} textAnchor="middle" lang="zh-CN">{w}</text></g>)}</svg>
}
