import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import test from 'node:test'
registerHooks({ load: (url, ctx, next) => (url.endsWith('.json') ? next(url, { ...ctx, importAttributes: { type: 'json' } }) : next(url, ctx)) })
const { scenes, pals } = await import('../src/scenes.ts'), { allWords, words } = await import('../src/content.ts'), { deck } = await import('../src/flow.ts'), store = await import('../src/store.ts'), tone = await import('../src/tone.ts')
const at = (a: string) => new URL(`../public/${a.includes('/') ? a : `audio/${a}`}.mp3`, import.meta.url)

test('every word and every line of a talk has its recording and picture', () => {
  for (const w of allWords) assert.ok(existsSync(at(w.a)), w.h)
  for (const s of scenes) {
    assert.ok(existsSync(new URL(`../public/scenes/${s.id}.webp`, import.meta.url)), s.id)
    for (const t of s.turns) { assert.ok(t.good.length && t.poor.length); for (const l of [t, ...t.good]) assert.ok(existsSync(at(l.a)), l.t.join('')); for (const r of t.poor) assert.ok(r.why, r.t.join('')) }
  }
  for (const l of Object.values(pals).flat()) assert.ok(existsSync(at(l.a)), l.t.join(''))
})

test('swiping begins with what is due, and never runs dry', () => {
  store.addCards(['你', '好', '我']); const due = { ...store.get(), cards: { ...store.get().cards } }
  due.cards['我'] = { ...due.cards['我'], due: 1 }; for (const h of ['你', '好']) due.cards[h] = { ...due.cards[h], due: Date.now() + 9e8 }
  const list = deck('mix', due); assert.equal(list[0], '我'); assert.equal(new Set(list).size, list.length); assert.equal(list.length, allWords.length)
  assert.ok(deck('2', due).every((h) => words[h].l === 2)); assert.ok(!deck('new', due).includes('你'))
})

test('the tones of recorded words are heard', { skip: !hasFfmpeg() }, () => {
  const hear = (h: string) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', at(words[h].a).pathname, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-']); return tone.track(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))) }
  const list = allWords.filter((w) => w.a.startsWith('people/') && w.t.length === 2).slice(0, 60); let right = 0, all = 0, caught = 0
  for (const w of list) {
    const t = hear(w.h), said = tone.saidTones(w), m = tone.judge(t, said, tone.NEW_VOICE); assert.ok(m, w.h)
    for (const x of m) { all++; if (x.ok) right++ }
    // Held against a word with another first tone, as if it had been said wrong.
    if (!tone.judge(t, [said[0] === 4 ? 2 : 4, said[1]], tone.NEW_VOICE)![0].ok) caught++
  }
  assert.ok(right / all > 0.88, `${right} of ${all} right tones accepted`); assert.ok(caught / list.length > 0.65, `${caught} of ${list.length} wrong tones caught`)
})
test('the computer voice says the tones of its words too', { skip: !hasFfmpeg() }, () => {
  const list = allWords.filter((w) => !w.a.includes('/') && !w.say && w.t.length > 1 && w.t.length === w.h.length); let right = 0, all = 0; const off: string[] = []
  for (const w of list) {
    const b = execFileSync('ffmpeg', ['-v', 'error', '-i', at(w.a).pathname, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'])
    const m = tone.judge(tone.track(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))), tone.saidTones(w), tone.NEW_VOICE); assert.ok(m, w.h)
    for (const x of m) { all++; if (x.ok) right++; else off.push(w.h) }
  }
  assert.ok(right / all > 0.9, `${right} of ${all} right, wrong in ${off}`)
})
test('silence is not judged', () => { assert.equal(tone.judge(tone.track(new Float32Array(16000)), [1, 2], tone.NEW_VOICE), null) })
function hasFfmpeg() { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true } catch { return false } }
