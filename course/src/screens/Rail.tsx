import { useEffect, useRef, useState } from 'react'
import { units } from '../content'

/** A thin strip down the right side with a mark for every unit. Tap one, or run a thumb along it, to get there. */
export function Rail({ here }: { here: number }) {
  const [on, setOn] = useState(0), [tag, setTag] = useState<{ n: number; y: number } | null>(null), box = useRef<HTMLElement>(null), held = useRef(false)
  useEffect(() => {
    const seen = new Map<number, number>(), o = new IntersectionObserver((l) => { for (const e of l) seen.set(Number(e.target.id.slice(5)), e.isIntersecting ? 1 : 0); setOn([...seen].filter(([, v]) => v).map(([n]) => n).sort((a, b) => a - b)[0] ?? 0) }, { rootMargin: '-35% 0px -45% 0px' })
    for (const u of units) { const e = document.getElementById(`unit-${u.n}`); if (e) o.observe(e) }
    return () => o.disconnect()
  }, [])
  const jump = (n: number) => { if (n < 1) return scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); const e = document.getElementById(`unit-${n}`); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - (document.querySelector('.top')?.clientHeight ?? 60) - 8, behavior: 'instant' as ScrollBehavior }) }
  const at = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(), n = Math.min(units.length, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * (units.length + 1)))); if (n !== tag?.n) { jump(n); navigator.vibrate?.(4) } setTag({ n, y: Math.min(r.bottom - 20, Math.max(r.top + 20, e.clientY)) }) }
  const name = (n: number) => (n ? `${n}. ${units[n - 1].title}` : 'Today')
  return <><nav className="rail" ref={box} aria-label="Units" onPointerDown={(e) => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e) }} onPointerMove={(e) => held.current && at(e)} onPointerUp={() => { held.current = false; setTimeout(() => setTag(null), 500) }} onPointerCancel={() => { held.current = false; setTag(null) }}>
    {[0, ...units.map((u) => u.n)].map((n) => <button key={n} aria-label={n ? `Unit ${name(n)}` : 'Today'} aria-current={n === on ? 'true' : undefined} className={`${n === on ? 'on' : ''} ${n === here ? 'here' : n && n < here ? 'past' : ''}`} onKeyDown={(e) => e.key === 'Enter' && jump(n)}><i /></button>)}</nav>
    {tag && <span className="rail-tag" style={{ top: tag.y }}>{name(tag.n)}{tag.n === here ? ', you are here' : ''}</span>}</>
}
