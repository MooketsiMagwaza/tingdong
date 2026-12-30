// Listens to clips with the course's own tone check, for record.py. Each line in is {f: raw 16 kHz floats, t: tones}, each line out how far off they were.
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { createInterface } from 'node:readline'
registerHooks({ load: (url, ctx, next) => url.endsWith('.json') ? next(url, { ...ctx, importAttributes: { type: 'json' } }) : next(url, ctx) })
const { judge, track, NEW_VOICE } = await import('../src/tone.ts')
for await (const line of createInterface({ input: process.stdin })) {
  const { f, t } = JSON.parse(line), b = readFileSync(f)
  const heard = judge(track(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))), t, NEW_VOICE)
  console.log(heard ? heard.reduce((a, x) => a + (x.ok ? 0 : 10 + x.sure), 0) : 99)
}
