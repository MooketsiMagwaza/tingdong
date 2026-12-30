import { useDeferredValue, useMemo, useState } from 'react'
import { allWords, units } from '../content'
import { plain } from '../pinyin'
import { strength } from '../srs'
import { useStore } from '../store'
import { Art, Say, Sub } from '../ui'
import { LEVELS, WordSheet } from './Words'

const SHOW: [string, string][] = [['all', 'All'], ['1', 'HSK 1'], ['2', 'HSK 2'], ['new', 'Not met'], ['weak', 'Shaky'], ['solid', 'Solid']]
export function Dictionary({ onBack }: { onBack: () => void }) {
  const [q, setQ] = useState(''), [show, setShow] = useState('all'), [word, setWord] = useState<string | null>(null), cards = useStore((s) => s.cards), find = useDeferredValue(q)
  const list = useMemo(() => {
    const t = find.trim().toLowerCase(), p = plain(t)
    return allWords.filter((w) => { const s = strength(cards[w.h]); return show === 'all' || (show === 'new' ? s === 0 : show === 'weak' ? s === 1 || s === 2 : show === 'solid' ? s >= 3 : String(w.l) === show) })
      .map((w) => ({ w, r: !t ? w.u : w.h === t ? 0 : w.h.includes(t) || t.includes(w.h) ? 1 : p && plain(w.p) === p ? 2 : w.g.toLowerCase().split(/[;,()]/).some((g) => g.trim().replace(/^to /, '') === t) ? 3 : t.length > 1 && w.g.toLowerCase().split(/[^a-z']+/).includes(t) ? 3.5 : p && plain(w.p).startsWith(p) ? 4 : t.length > 1 && w.g.toLowerCase().includes(t) ? 5 : 99 }))
      .filter((x) => x.r < 99).sort((a, b) => a.r - b.r).map((x) => x.w)
  }, [find, show, cards])
  return <Sub title="Dictionary" art="search" note="All 491 words. Search in English, pinyin or Chinese." onBack={onBack}>
    <input className="typed left" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="tea, cha or 茶" aria-label="Search" autoCapitalize="none" autoCorrect="off" />
    <div className="pick">{SHOW.map(([k, t]) => <button key={k} aria-pressed={show === k} onClick={() => setShow(k)}>{t}</button>)}</div>
    <p className="hint" aria-live="polite">{list.length} word{list.length === 1 ? '' : 's'}</p>
    {!list.length && <div className="empty"><Art name="oops" /><p className="scrawl">not in HSK 1 or 2</p></div>}
    <ul className="wordlist tall">{list.map((w) => <li key={w.h}><button onClick={() => setWord(w.h)}><b lang="zh-CN">{w.h}</b><span>{w.p}</span><em>{w.g}</em></button><i className={`h${strength(cards[w.h])} pip`} title={`${LEVELS[strength(cards[w.h])]}, ${units[w.u - 1].title}`} /><Say small a={w.a} label={w.h} /></li>)}</ul>
    <WordSheet h={word} onClose={() => setWord(null)} /></Sub>
}
