import raw from './data/scenes.json'
import type { Line } from './more.ts'
export type Reply = Line & { why?: string }
export type Turn = Line & { good: Reply[]; poor: Reply[] }
export type Scene = { id: string; unit: number; en: string; zh: string; who: string; turns: Turn[] }
export type PalName = 'cat' | 'panda' | 'goose'
export const { scenes, pals } = raw as unknown as { scenes: Scene[]; pals: Record<PalName, Line[]> }
export const palNames: Record<PalName, string> = { cat: 'Mo', panda: 'Doubao', goose: 'Dabai' }
