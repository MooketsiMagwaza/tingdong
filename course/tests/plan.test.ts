import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ load: (url, ctx, next) => url.endsWith('.json') ? next(url, { ...ctx, importAttributes: { type: 'json' } }) : next(url, ctx) })
const S = await import('../src/store.ts')
const { newCard, DAY, startOfDay } = await import('../src/srs.ts')
const { allWords, nodes, units, words } = await import('../src/content.ts')
const { makeLesson, pointsOf, tone, toneSpots, canTone } = await import('../src/lesson.ts')
const { charList, chars, drills, grammar, sounds } = await import('../src/more.ts')
const P = await import('../src/place.ts')
const late = () => ({ ...newCard(Date.now() - DAY), ivl: 5, reps: 3 }), ids = () => S.plan(S.get()).map((x) => x.id)

test('the first day has a lesson, characters and sounds, and stays the same once it has begun', () => {
  S.reset(); assert.deepEqual(ids(), ['ears', 'lesson', 'chars']); assert.equal(S.plan(S.get())[0].name, 'The four tones', 'nothing asks about tones before they were explained')
  S.set({ heard: ['first-tones'] }); assert.deepEqual(ids(), ['lesson', 'chars', 'ears'])
  S.finish('u1-0', units[0].words.slice(0, 5), 20)
  assert.deepEqual(ids(), ['lesson', 'chars', 'ears'], 'finishing a lesson adds nothing to the same day')
})
test('characters that are due are in the plan, before new ones', () => {
  S.reset(); S.set({ chars: Object.fromEntries(charList.slice(0, 12).map((c) => [c.c, late()])) })
  assert.match(S.plan(S.get()).find((x) => x.id === 'chars')!.name, /^Write 12 again/)
})
test('a full pile of reviews holds back new lessons', () => {
  S.reset(); S.set({ cards: Object.fromEntries(allWords.slice(0, 80).map((w) => [w.h, late()])) })
  assert.ok(!ids().includes('lesson')); assert.equal(S.plan(S.get())[0].name, 'Review 30 cards')
  S.mark('cards'); assert.ok(S.plan(S.get())[0].done, 'thirty of eighty is enough for one day')
})
test('a word missed in a quiz is back among the cards by tomorrow', () => {
  S.reset(); S.set({ cards: { 买: { ...newCard(Date.now()), ivl: 20, due: Date.now() + 20 * DAY, reps: 4 } } })
  S.answer(false, '买', 'type'); assert.equal(S.get().cards['买'].due, startOfDay(Date.now()) + DAY)
  S.answer(true, '买', 'meaning'); S.answer(true, '买', 'meaning'); assert.ok(S.get().slips['买'], 'two easy answers do not clear a hard miss')
  S.answer(true, '买', 'type'); S.answer(true, '买', 'type'); assert.ok(!S.get().slips['买'])
})
test('the sides of a card keep apart', () => {
  S.reset(); const soon = Date.now() + DAY
  S.set({ cards: { 买: { ...late(), ivl: 14, s: 14, last: Date.now() - 14 * DAY } }, sides: { 'r:买': { ...late(), due: soon } } })
  S.gradeCard('买', 'good'); assert.ok(S.get().sides['r:买'].due > Date.now() + 5 * DAY)
})
test('words known already come for review over two weeks, not all at once', () => {
  S.reset(); S.addKnown(allWords.slice(0, 280).map((w) => w.h)); assert.equal(S.dueAll(S.get()).length, 0)
  const by = new Map<number, number>(); for (const c of Object.values(S.get().cards)) by.set(c.due, (by.get(c.due) ?? 0) + 1)
  assert.equal(by.size, 14); assert.ok(Math.max(...by.values()) <= 20)
})
test('a saved copy comes back whole, and anything else is refused', () => {
  S.reset(); S.finish('u1-0', ['你', '好'], 20); const text = S.exportData(); S.reset()
  const x = S.readCopy(text)!; assert.deepEqual(Object.keys(x.cards), ['你', '好']); S.restore(x); assert.equal(S.get().done['u1-0'], 1)
  for (const bad of ['', '{}', '[1]', '{"cards":[],"days":{},"done":{}}', 'null']) assert.equal(S.readCopy(bad), null)
  const odd = S.readCopy('{"cards":{"你":{"due":"x"}},"days":{},"done":{},"goal":"many","evil":1}')!; assert.equal(Object.keys(odd.cards).length, 0); assert.equal(odd.goal, 40); assert.ok(!('evil' in odd))
})
test('every pattern is taught in a lesson, and every new word is asked about more than once', () => {
  const taught = nodes.flatMap(pointsOf); assert.equal(taught.length, grammar.length); assert.equal(new Set(taught).size, grammar.length)
  for (const n of nodes.filter((x) => x.kind === 'lesson')) { const ex = makeLesson(n); for (const h of n.words) assert.ok(ex.filter((e) => (e.kind === 'choose' || e.kind === 'type') && e.word.h === h).length >= 2, `${n.id} ${h}`) }
})
test('a third tone that changes is never asked for', () => {
  for (const w of allWords.filter(canTone)) { if (!toneSpots(w).length) continue; for (let i = 0; i < 6; i++) { const e = tone(w, Math.random); assert.ok(e.kind === 'tone' && !(w.t[e.at] === 3 && w.t[e.at + 1] === 3), w.h) } }
})
test('不 and 一 are written the way they are said', () => {
  const said = (zh: string) => units.flatMap((u) => u.sentences).concat(drills.flatMap((d) => d.lines) as never).filter((s) => s.t.includes(zh))
  for (const s of said('不')) { const i = s.t.indexOf('不'), next = s.p[i + 1]; if (/[àèìòùǜ]/.test(next?.normalize('NFC')[next.search(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/)] ?? '')) assert.equal(s.p[i], 'bú', s.t.join('')) }
  assert.ok(said('一').some((s) => s.p[s.t.indexOf('一')] === 'yí')); assert.ok(said('一').some((s) => s.p[s.t.indexOf('一')] === 'yì'))
})
test('a character comes after the ones it is built from', () => {
  const at = new Map(charList.map((c, i) => [c.c, i]))
  for (const c of charList) for (const [p] of c.parts) if (p !== c.c && at.has(p)) assert.ok(at.get(p)! < at.get(c.c)!, `${p} in ${c.c}`)
  assert.equal(chars['妈'].by![0], '马'); assert.equal(sounds.steps.length, 8)
})
test('the level check finds the right unit and stops', () => {
  for (const real of [1, 2, 5, 9, 15, 16, 24, 26]) { let p = P.begin(), n = 0; while (!P.settled(p) && n++ < 9) { assert.equal(P.ask(p).length, P.EACH); p = P.step(p, p.mid < real ? 5 : 0) } assert.ok(n <= 6); assert.equal(P.unitOf(p), Math.min(25, real)) }
  assert.ok(words['你'])
})
