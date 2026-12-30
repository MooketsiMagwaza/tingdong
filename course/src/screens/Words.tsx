import { useEffect, useState } from 'react'
import { words } from '../content'
import { recall } from '../mind'
import { chars, examples } from '../more'
import { mixedWith } from '../quiz'
import { inWords, strength } from '../srs'
import { addCards, useStore } from '../store'
import { canHear, SayIt } from '../ear'
import { Icon, Ruby, Say, Shadow, Sheet, ToneMarks } from '../ui'

export const LEVELS = ['Not met', 'New', 'Learning', 'Familiar', 'Solid']
export function WordSheet({ h, onClose }: { h: string | null; onClose: () => void }) {
  const [at, setAt] = useState(h), [more, setMore] = useState(false), s = useStore((x) => x)
  useEffect(() => { setAt(h); setMore(false) }, [h])
  const w = at && h ? words[at] : null, card = w ? s.cards[w.h] : undefined, know = w ? s.know[w.h] : undefined
  const lines = w ? examples(w.h) : [], mixed = w ? mixedWith(s.mix, w.h).slice(0, 3) : []
  return (
    <Sheet open={!!w} onClose={onClose} label={w ? `Word: ${w.g}` : 'Word'}>
      {w && <div className="word-sheet" key={w.h}>
        <div className="big hz" lang="zh-CN">{w.h}</div>
        <div className="py">{w.p}</div>
        <div className="gl">{w.g}</div>
        <Say a={w.a} label={w.h} />
        <p className="voice">{w.a.includes('/') ? <><Icon n="check" size={15} /> Said by a person.</> : 'Computer voice.'} Hear people use it: <a href={`https://youglish.com/pronounce/${encodeURIComponent(w.h)}/chinese`} target="_blank" rel="noreferrer">in videos</a>, <a href={`https://forvo.com/word/${encodeURIComponent(w.h)}/#zh`} target="_blank" rel="noreferrer">word by word</a></p>
        {w.say && <p className="hint">Heard in a phrase, because this word is light on its own: {w.say}</p>}
        <ToneMarks w={w} />
        {(card || know) && <p className="sure"><i style={{ width: `${recall(s, w.h, Date.now()) * 100}%` }} /><span>{Math.round(recall(s, w.h, Date.now()) * 100)}% sure you’d know it today{know ? `, ${know.ok} of ${know.n} right` : ''}</span></p>}
        {mixed.length > 0 && <div className="chips center"><span className="hint">You mix it up with</span>{mixed.map((x) => <button key={x} className="chip" onClick={() => setAt(x)}><b lang="zh-CN">{x}</b>{words[x].g.split(/[;,]/)[0]}</button>)}</div>}
        <div className="builds">{[...new Set([...w.h])].filter((c) => chars[c]).map((c) => <p key={c}><b lang="zh-CN">{c}</b><span><em>{chars[c].p}, {chars[c].g}</em>{chars[c].hook}</span></p>)}</div>
        {canHear(w) ? <SayIt key={w.h} w={w} /> : <Shadow key={w.h} a={w.a} />}
        {lines.slice(0, more ? 8 : 2).map((l) => <div className="example" key={l.a}><Ruby s={l} onWord={(t) => words[t] && setAt(t)} /><p>{l.en}</p><Say small a={l.a} label="Example sentence" />{l.id && <a className="hint" href={`https://tatoeba.org/sentences/show/${l.id}`} target="_blank" rel="noreferrer">Tatoeba {l.id}</a>}</div>)}
        {lines.length > 2 && !more && <button className="pill" onClick={() => setMore(true)}>More examples</button>}
        <p className="hint">HSK {w.l}, unit {w.u}. {LEVELS[strength(card)]}{card ? `, spacing ${inWords(card.ivl)}` : ''}.</p>
        {!card && <button className="pill" onClick={() => addCards([w.h])}>Add to my flashcards</button>}
      </div>}
    </Sheet>
  )
}
