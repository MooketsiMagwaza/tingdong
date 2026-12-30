import { useSyncExternalStore } from 'react'

/** Brings the sounds, strokes and books onto the device after the app has started, a few at a time. The service worker answers from the same cache. */
type Saved = { have: number; all: number; state: 'idle' | 'saving' | 'waiting' }
let now: Saved = { have: 0, all: 0, state: 'idle' }
const heard = new Set<() => void>()
const tell = (s: Partial<Saved>) => { now = { ...now, ...s }; heard.forEach((f) => f()) }
export const useOffline = () => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f) }, () => now)

const AT_ONCE = 5
/** The answer to "keep it on this device?". Nothing is fetched ahead before somebody says yes. */
const KEY = 'offline'
export const answer = () => { try { return localStorage.getItem(KEY) } catch { return 'no' } }
export function decide(yes: boolean) { try { localStorage.setItem(KEY, yes ? 'yes' : 'no') } catch { /* private window */ } tell({}); if (yes) void collect(true) }
let running = false
/** Mobile data is never used for this unless `asked`. */
export async function collect(asked = false) {
  if ((!asked && answer() !== 'yes') || running || !('serviceWorker' in navigator) || !('caches' in window)) return
  running = true
  try {
    await navigator.serviceWorker.ready
    const base = import.meta.env.BASE_URL, list: string[] = await (await fetch(`${base}files.json`)).json(), cache = await caches.open('course')
    const want = new Set(list.map((f) => new URL(base + encodeURI(f), location.href).href)), have = new Set<string>()
    // What an update no longer uses goes, so the course never takes more room than it has to.
    for (const r of await cache.keys()) { if (want.has(r.url)) have.add(r.url); else await cache.delete(r) }
    tell({ have: have.size, all: want.size, state: 'waiting' })
    const left = [...want].filter((u) => !have.has(u))
    const line = (navigator as { connection?: { saveData?: boolean; type?: string; effectiveType?: string } }).connection
    if (!left.length || (!asked && (line?.saveData || line?.type === 'cellular' || /2g|3g/.test(line?.effectiveType ?? '')))) return
    void navigator.storage?.persist?.()
    tell({ state: 'saving' })
    let failed = 0
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let u = left.shift(); u && failed < 5; u = left.shift()) {
        try { const r = await fetch(u, { priority: 'low' } as RequestInit); if (!r.ok) throw Error(String(r.status)); if (!(await cache.match(u))) await cache.put(u, r); have.add(u); failed = 0; if (have.size % 25 === 0) tell({ have: have.size }) } catch { failed++ }
      }
    }))
    tell({ have: have.size, state: 'waiting' })
  } catch { tell({ state: 'waiting' }) } finally { running = false }
}
if (typeof window !== 'undefined') addEventListener('online', () => void collect())
