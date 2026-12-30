import HanziWriter from 'hanzi-writer'
import { useEffect, useRef, useState } from 'react'

const load = (c: string, ok: (d: never) => void, no: (e?: unknown) => void) => { fetch(`${import.meta.env.BASE_URL}strokes/${c.codePointAt(0)!.toString(16)}.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((d) => ok(d as never), no) }

/** One character on practice paper. `show` plays it, `trace` follows an outline, `recall` is a blank square. */
export function Strokes({ c, mode, size = 250, onDone, replay = 0 }: { c: string; mode: 'show' | 'trace' | 'recall'; size?: number; onDone?: (misses: number) => void; replay?: number }) {
  const box = useRef<HTMLDivElement>(null), done = useRef(onDone), [bad, setBad] = useState(false); done.current = onDone
  useEffect(() => {
    const el = box.current!; let live = true; el.replaceChildren()
    const w = HanziWriter.create(el, c, { width: size, height: size, padding: size * 0.07, charDataLoader: load, onLoadCharDataError: () => live && setBad(true), strokeColor: '#1b1918', radicalColor: '#c9470f', outlineColor: '#dccfb9', highlightColor: '#f05a1a', drawingColor: '#1b1918', drawingWidth: 26, strokeAnimationSpeed: 1.3, delayBetweenStrokes: 140, showCharacter: false, showOutline: mode !== 'recall' })
    const t = setTimeout(() => { if (!live) return
      if (mode === 'show') void w.animateCharacter()
      else void w.quiz({ leniency: 1.25, showHintAfterMisses: mode === 'trace' ? 1 : 3, highlightOnComplete: true, onComplete: (s) => { if (live) setTimeout(() => live && done.current?.(s.totalMistakes), 650) } })
    }, 350)
    return () => { live = false; clearTimeout(t); try { w.cancelQuiz() } catch { /* not started */ } el.replaceChildren() }
  }, [c, mode, size, replay])
  return <div className="paper-sq" style={{ width: size, height: size }} aria-label={mode === 'show' ? `Stroke order of ${c}` : 'Writing square: draw the character with your finger or mouse'}>{bad && <p className="hint">The strokes for this one couldn't load.</p>}<div ref={box} /></div>
}
