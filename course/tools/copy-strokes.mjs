// Copies stroke data for just the characters the course teaches into public/strokes.
import fs from 'node:fs'
const { words } = JSON.parse(fs.readFileSync('src/data/content.json', 'utf8'))
const chars = [...new Set(Object.keys(words).join(''))], out = 'public/strokes', from = 'node_modules/hanzi-writer-data'
fs.mkdirSync(out, { recursive: true })
for (const c of chars) fs.copyFileSync(`${from}/${c}.json`, `${out}/${c.codePointAt(0).toString(16)}.json`)
for (const f of fs.readdirSync(from)) if (/ARPHIC|LICENSE|COPYING/i.test(f)) fs.copyFileSync(`${from}/${f}`, `${out}/${f}`)
console.log(chars.length, 'characters')
