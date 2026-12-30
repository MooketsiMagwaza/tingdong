import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ load: (url, ctx, next) => url.endsWith('.json') ? next(url, { ...ctx, importAttributes: { type: 'json' } }) : next(url, ctx) })
const S = await import('../src/store.ts')
const { share, allWords, words } = await import('../src/content.ts')
const DAY = 86_400_000

test('a word saved from a video comes back for review like any other', () => {
  const at = Date.now(), chilli = { h: '辣椒', p: 'làjiāo', g: 'hot pepper; chili', at, line: '你要不要加一点辣椒？', en: 'Do you want to add some chilli?' }
  assert.equal(S.bringIn([chilli, { h: '谢谢', p: 'xièxie', g: 'to thank', at }]), 2)
  assert.equal(S.bringIn([chilli]), 0, 'the same word is taken in once')
  assert.ok(S.dueAll(S.get()).includes('辣椒'))
  assert.equal(S.cardWord(S.get(), '辣椒')?.p, 'làjiāo')
  assert.equal(S.cardWord(S.get(), '谢谢')?.g, words['谢谢'].g, 'a word of the course keeps its own card')
  S.gradeCard('辣椒', 'good')
  assert.ok(S.get().cards['辣椒'].due > at)
  assert.equal(S.get().know['辣椒'], undefined, 'the chart only holds words of the course')
  const later = S.dueAll(S.get(), at + 400 * DAY)
  assert.ok(later.includes('辣椒')); assert.ok(!later.includes('l:辣椒'), 'there is no clip to listen to')
})
test('taking it off the list takes its cards too, but not those of the course', () => {
  S.dropOwn('辣椒'); S.dropOwn('谢谢')
  assert.equal(S.get().cards['辣椒'], undefined); assert.ok(S.get().cards['谢谢'])
  assert.ok(!S.dueAll(S.get(), Date.now() + 400 * DAY).some((k) => k.includes('辣椒')))
})
test('somebody who begins gets the words of the first lesson', () => { assert.deepEqual(S.newWords({ ...S.get(), cards: {} }, 2), ['你', '好']) })
test('later the words said most often come first', () => {
  const odd = Object.fromEntries([...allWords].sort((a, b) => a.f - b.f).slice(0, 40).map((w) => [w.h, S.get().cards[w.h]])), first = S.newWords({ ...S.get(), cards: odd }, 25), f = first.map((h) => words[h].f)
  assert.deepEqual(f, [...f].sort((a, b) => b - a))
  for (const h of ['在', '这', '说', '知道', '去', '就']) assert.ok(first.includes(h), h)
  assert.ok(share(first) > 0.28, `25 words are ${share(first)} of speech`)
  assert.ok(share(allWords.map((w) => w.h)) > 0.5)
})
