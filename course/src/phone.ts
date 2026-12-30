import type { Own } from './store.ts'

/** Inside the Android app the page can ask it for a few things a browser can't do. Each call carries the word the app gave to this page alone. */
type App = { saved(w: string): string; captions(w: string): void; placed?(w: string): boolean; place?(w: string): void; say(w: string, text: string): void; share(w: string, name: string, text: string): void }
const win = (typeof window === 'undefined' ? {} : window) as { tingdongApp?: App; tingdongWord?: string }
const app = win.tingdongApp, word = win.tingdongWord ?? ''

/** Undefined in a browser. */
export const phone = app && word ? {
  captions: () => app.captions(word),
  /** False when the word of the day could still be put on the home screen. */
  placed: () => app.placed?.(word) ?? true,
  place: () => app.place?.(word),
  say: (text: string) => app.say(word, text),
  share: (name: string, text: string) => app.share(word, name, text),
} : undefined

/** Words and lines saved in the captions. */
export function saved(): Own[] {
  if (!phone) return []
  try { return (JSON.parse(app!.saved(word)) as { zh: string; pinyin: string; en: string; at: number; line?: string; lineEn?: string }[]).map((s) => ({ h: s.zh, p: s.pinyin, g: s.en, at: s.at, ...(s.line ? { line: s.line, en: s.lineEn } : {}) })) } catch { return [] }
}
