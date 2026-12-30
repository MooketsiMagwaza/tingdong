import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
registerHooks({ load: (url, ctx, next) => url.endsWith('.json') ? next(url, { ...ctx, importAttributes: { type: 'json' } }) : next(url, ctx) })
const { words } = await import('../src/content.ts')
const list: string[][] = JSON.parse(readFileSync(new URL('../public/daily.json', import.meta.url), 'utf8'))

test('there is a word for every day of the year, each one from the course', () => {
  assert.ok(list.length > 365); assert.equal(new Set(list.map((w) => w[0])).size, list.length)
  for (const [h, p, g] of list) { assert.equal(words[h]?.p, p, h); assert.ok(g.length > 0 && g.length < 45, h) }
})
test('its example has the word in it', () => { for (const [h, , , line] of list) assert.ok(!line || line.includes(h), h) })
