import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ load: (url, ctx, next) => url.endsWith('.json') ? next(url, { ...ctx, importAttributes: { type: 'json' } }) : next(url, ctx) })
const { allWords, words, units } = await import('../src/content.ts')
const M = await import('../src/mind.ts')
const Q = await import('../src/quiz.ts')
const L = await import('../src/lesson.ts')
const P = await import('../src/pinyin.ts')
const X = await import('../src/more.ts')
const { newCard, review, memory, DAY } = await import('../src/srs.ts')
const now = 1_800_000_000_000
const empty = () => ({ know: {}, cards: {} }) as import('../src/mind.ts').Mind

test('right answers raise the chance, wrong ones lower it, time wears it down', () => {
  const m = empty(), a = M.recall(m, '买', now)
  m.know['买'] = M.learn(m, '买', 'meaning', true, now); const b = M.recall(m, '买', now); assert.ok(b > a)
  assert.ok(M.recall(m, '买', now + 20 * DAY) < b)
  m.know['买'] = M.learn(m, '买', 'meaning', false, now); assert.ok(M.recall(m, '买', now) < b)
})
test('a hard question teaches the model more than an easy one', () => {
  const m = empty(); assert.ok(M.learn(m, '买', 'type', true, now).v > M.learn(m, '买', 'meaning', true, now).v)
})
test('someone who always answers gets harder questions, someone who misses gets easier ones', () => {
  const run = (ok: boolean) => { const m = empty(), past: { h: string; ok: boolean; at: number }[] = []; let d = 0, n = 0
    const pool = units[0].words
    for (let i = 0; i < 60; i++) { const q = Q.nextQuestion(pool, past, m, { skills: Q.MIXED, mix: {} }, now)!; const { h, skill } = L.about(q); if (i >= 30) { d += M.HARD[skill]; n++ } m.know[h!] = M.learn(m, h!, skill, ok, now); past.push({ h: h!, ok, at: i }) }
    return d / n }
  // One run is a small sample of random questions, so compare the average of many.
  const mean = (ok: boolean) => { let t = 0; for (let i = 0; i < 12; i++) t += run(ok); return t / 12 }
  const hi = mean(true), lo = mean(false); assert.ok(hi > lo + 0.4, `${hi} ${lo}`)
})
test('knowing a word by sight is not taken for being able to say it', () => {
  const m = empty(); for (let i = 0; i < 6; i++) m.know['买'] = M.learn(m, '买', 'meaning', true, now)
  assert.ok(M.chance(m, '买', 'meaning', now) > 0.85); assert.ok(M.chance(m, '买', 'type', now) < 0.3); assert.ok(M.recall(m, '买', now) < 0.6)
})
test('a long run of answers settles near the truth, a little on the careful side', () => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sig = (x: number) => 1 / (1 + Math.exp(-x))
  const guess = (s: import('../src/mind.ts').Skill) => { return (M.chance({ know: { 买: { v: -40, n: 1, ok: 0, run: 0, at: now } }, cards: {} }, '买', s, now)) }
  for (const th of [0, 1, 2.5]) { let sum = 0
    for (let w = 0; w < 120; w++) { const m = empty(); for (let i = 0; i < 30; i++) { const s = Q.MIXED[Math.floor(rnd() * Q.MIXED.length)], g = guess(s); m.know['买'] = M.learn(m, '买', s, rnd() < g + (1 - g) * sig(th - M.HARD[s]), now) } sum += M.recall(m, '买', now) }
    const off = sum / 120 - sig(th - 0.2); assert.ok(off < 0.03 && off > -0.13, `${th}: ${off.toFixed(2)}`) }
})
test('a missed word comes back, but not straight away', () => {
  const past = [{ h: '买', ok: false, at: 0 }], pool = ['买', '卖', '书', '钱', '看', '听', '说', '写']
  for (let i = 1; i < 3; i++) { const q = Q.nextQuestion(pool, past, empty(), { skills: ['meaning'], mix: {} }, now)!; const h = L.about(q).h!; assert.notEqual(h, '买'); past.push({ h, ok: true, at: i }) }
  assert.equal(L.about(Q.nextQuestion(pool, past, empty(), { skills: ['meaning'], mix: {} }, now)!).h, '买')
})
test('words mixed up before are offered against each other', () => {
  let n = 0; for (let i = 0; i < 20; i++) { const q = Q.question('买', 'hanzi', { skills: ['hanzi'], mix: { '买>卖': 2 } }, false)!; if (q.kind === 'choose' && q.options.some((o) => o.h === '卖')) n++ }
  assert.equal(n, 20)
})
test('every word can be asked in every kind that suits it, with fair choices', () => {
  const none: Record<string, number> = {}
  for (const w of allWords) for (const s of Q.MIXED) for (const hard of [false, true]) {
    const q = Q.question(w.h, s, { skills: Q.MIXED, mix: {}, upTo: 25 }, hard)
    if (!q) { none[s] = (none[s] ?? 0) + 1; continue }
    if ('options' in q) { const o = q.options.map((x: any) => x.h ?? x); assert.equal(new Set(o).size, o.length); assert.ok(o.length >= 3, `${w.h} ${s}`) }
    if (q.kind === 'choose') q.options.forEach((a, i) => q.options.slice(i + 1).forEach((b) => assert.ok(!L.clash(a, b), `${a.h}/${b.h}`)))
    if (q.kind === 'pinyin') assert.ok(q.options.includes(w.p))
  }
  assert.ok((none.read ?? 0) < 80, `no sentence: ${JSON.stringify(none)}`)
})
test('typed pinyin is forgiving about tones and spacing', () => {
  assert.ok(P.samePinyin('bu keqi', 'bú kèqi')); assert.ok(P.samePinyin('lu', 'lǜ')); assert.ok(P.samePinyin('lv4', 'lǜ')); assert.ok(!P.samePinyin('mai', 'mǎn'))
})
test('spacing waits longer each time, and a slip brings the card back now', () => {
  let c = newCard(now), t = now, last = 0
  for (let i = 0; i < 5; i++) { c = review(c, 'good', t); assert.ok(c.ivl >= last); last = c.ivl; t = c.due }
  assert.ok(last > 60); assert.ok(Math.abs(memory(c, c.last! + c.s! * DAY) - 0.9) < 0.01)
  const slip = review(c, 'again', t); assert.equal(slip.due, t); assert.ok(review(slip, 'good', t).ivl < c.ivl)
  const old = review({ due: now, ivl: 7, ease: 2.4, reps: 3, lapses: 0 }, 'good', now); assert.ok(old.ivl > 7, 'cards saved by the older version keep their progress')
})
test('the character course is complete', () => {
  for (const w of allWords) for (const c of w.h) { const k = X.chars[c]; assert.ok(k, c); assert.ok(k.hook && k.g && k.parts.length && k.u <= w.u) }
  assert.equal(X.charList.length, 371); assert.ok(X.real.length > 500)
  for (const b of X.blocks) for (const i of b.items) assert.ok(i.eg.length || X.chars[i.c], `${i.c} is never used`)
})
