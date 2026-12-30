import { useState } from 'react'
import { words } from '../content'
import { recall } from '../mind'
import { MIXED } from '../quiz'
import { useStore } from '../store'
import { Art, Button, Mark, Say, Sub } from '../ui'
import { WordSheet } from './Words'
import type { Go } from '../App'

export function Mistakes({ go, onBack }: { go: Go; onBack: () => void }) {
  const s = useStore((x) => x), [word, setWord] = useState<string | null>(null), now = Date.now()
  const list = Object.entries(s.slips).filter(([h]) => words[h]).sort((a, b) => b[1].n - a[1].n || b[1].at - a[1].at)
  const pairs = pairsOf(s.mix)
  return <Sub title="Mistakes" art="oops" note={s.fixed ? `${s.fixed} fixed so far. Two right answers clear a word.` : 'Two right answers clear a word.'} onBack={onBack}>
    {!list.length ? <div className="empty"><Art name="rest" /><p className="scrawl">nothing to fix. sleep well</p></div> : <Button icon="again" onClick={() => go({ t: 'quizrun', plan: { name: 'My mistakes', pool: list.map(([h]) => h), skills: MIXED, count: Math.min(20, Math.max(6, list.length * 2)), step: 'quiz' } })}>{`Fix ${Math.min(10, list.length)} now`}</Button>}
    {pairs.length > 0 && <><h2>You mix these up</h2><div className="mixups">{pairs.slice(0, 8).map(([a, b, n]) => <button key={a + b} onClick={() => go({ t: 'quizrun', plan: { name: `${a} or ${b}`, pool: [a, b, ...neighbours(a, b)], skills: ['meaning', 'hanzi', 'listen', 'pinyin'], count: 8 } })}><span><b lang="zh-CN">{a}</b><small>{words[a].g.split(/[;,(]/)[0]}</small></span><i style={{ height: 2 + Math.min(8, n * 1.6) }} /><span><b lang="zh-CN">{b}</b><small>{words[b].g.split(/[;,(]/)[0]}</small></span></button>)}</div><p className="hint">A thicker line means more mix-ups. Tap one to practise the pair.</p></>}
    {list.length > 0 && <><h2>Words to fix</h2><ul className="missed">{list.map(([h, x]) => <li key={h}><Mark ok={false} size={30} still /><button onClick={() => setWord(h)}><b lang="zh-CN">{h}</b><span>{words[h].p}, {words[h].g}</span><small>Missed {x.n === 1 ? 'once' : `${x.n} times`}, {x.left} right to clear it. {Math.round(recall(s, h, now) * 100)}% sure today.</small></button><Say small a={words[h].a} label={h} /></li>)}</ul></>}
    <WordSheet h={word} onClose={() => setWord(null)} /></Sub>
}
const neighbours = (a: string, b: string) => Object.values(words).filter((w) => w.h !== a && w.h !== b && (w.u === words[a].u || w.u === words[b].u)).slice(0, 2).map((w) => w.h)
export function pairsOf(mix: Record<string, number>): [string, string, number][] {
  const m = new Map<string, number>()
  for (const [k, n] of Object.entries(mix)) { const [a, b] = k.split('>').sort(); if (words[a] && words[b]) m.set(`${a}>${b}`, (m.get(`${a}>${b}`) ?? 0) + n) }
  return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => [k.split('>')[0], k.split('>')[1], n])
}
