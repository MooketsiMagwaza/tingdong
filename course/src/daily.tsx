import { useEffect, useState } from 'react'
import { words } from './content'
import { phone } from './phone'
import { Icon, Say } from './ui'

/** The word of the day. The home screen of a phone shows the same one, out of the same list. */
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000)
let list: Promise<string[][]> | undefined
export function Daily({ onWord }: { onWord: (h: string) => void }) {
  const [w, setW] = useState<string[]>(), [day, setDay] = useState(today), [placed, setPlaced] = useState(() => !phone || phone.placed())
  useEffect(() => { list ??= fetch(`${import.meta.env.BASE_URL}daily.json`).then((r) => r.json()); list.then((l) => setW(l[day % l.length]), () => { list = undefined }) }, [day])
  useEffect(() => { const look = () => { setDay(today()); setPlaced(!phone || phone.placed()) }; addEventListener('focus', look); return () => removeEventListener('focus', look) }, [])
  if (!w || !words[w[0]]) return null
  return <section className={`daily d${day % 4}`}><button className="daily-word" onClick={() => onWord(w[0])}><small>Word of the day</small><b className="hz" lang="zh-CN">{w[0]}</b><span className="py">{w[1]}</span><span>{w[2]}</span></button><Say small a={words[w[0]].a} label={w[0]} />
    {!placed && <button className="pill" onClick={() => phone!.place()}><Icon n="plus" size={18} /> Put it on my home screen</button>}</section>
}
