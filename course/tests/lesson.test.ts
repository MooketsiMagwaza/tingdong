import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ load: (url, ctx, next) => url.endsWith('.json') ? next(url, { ...ctx, importAttributes: { type: 'json' } }) : next(url, ctx) })
const { nodes, units, words, exams, allWords } = await import('../src/content.ts')
const L = await import('../src/lesson.ts')

test('every path node makes a playable set', () => {
  for (const n of nodes) if (n.kind !== 'cards') for (let k = 0; k < 5; k++) {
    const ex = L.makeLesson(n)
    assert.ok(ex.length >= 7, `${n.id} has ${ex.length}`)
    for (const e of ex) {
      if (e.kind === 'choose') {
        assert.equal(e.options.length, 4)
        e.options.forEach((a, i) => e.options.slice(i + 1).forEach((b) => assert.ok(!L.clash(a, b), `${n.id}: ${a.h} / ${b.h}`)))
      }
      if (e.kind === 'tone') assert.ok(e.word.t[e.at] >= 1 && e.word.t[e.at] <= 4)
      if (e.kind === 'match') assert.ok(e.words.length >= 3, n.id)
      if (e.kind === 'build') { const bank = [...e.bank]; for (const t of L.spoken(e.sentence)) { const i = bank.indexOf(t); assert.ok(i >= 0); bank.splice(i, 1) } }
      if (e.kind === 'gap') { assert.equal(new Set(e.options).size, 3); assert.ok(e.options.includes(e.sentence.t[e.at])) }
      if (e.kind === 'hear') assert.equal(new Set(e.options).size, 3)
    }
  }
})
test('content is complete', () => {
  assert.equal(units.length, 25); assert.equal(allWords.length, 491)
  assert.deepEqual(exams.map((e: any) => e.sections.flatMap((s: any) => s.qs).length), [40, 60])
  for (const w of allWords) assert.equal(w.t.length, [...w.h].filter((c: string) => c !== '儿' || ['儿子', '女儿'].includes(w.h)).length, w.h)
  for (const n of nodes) for (const h of n.words) assert.ok(words[h])
})
test('time word and subject may swap', () => {
  const s = { t: ['今天', '我', '很', '忙', '。'], p: [], en: '', a: '' }
  assert.ok(L.sentenceOk(s, ['我', '今天', '很', '忙'])); assert.ok(!L.sentenceOk(s, ['很', '我', '今天', '忙']))
})

test('a repeated question keeps its answer and its choices', () => {
  for (const e of nodes.filter((n) => n.kind !== 'cards').slice(0, 12).flatMap((n) => L.makeLesson(n))) {
    const r = L.reshuffled(e) as any, o = e as any
    assert.notEqual(r, e); assert.equal(r.kind, e.kind); assert.equal(r.word, o.word); assert.equal(r.sentence, o.sentence)
    for (const k of ['options', 'bank']) if (o[k]) assert.deepEqual(new Set(r[k]), new Set(o[k]))
  }
})
test('words that would both be right never share a question', () => {
  for (const [a, b] of [['前', '前面'], ['分', '分钟']]) assert.ok(L.clash(words[a], words[b]))
  assert.ok(!L.clash(words['买'], words['卖']), 'opposites should still be offered together')
})
