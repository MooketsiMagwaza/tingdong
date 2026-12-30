// Needs a built site: npm run build. Set CHROMIUM when the browser has another name.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { launch, serve, wait } from '../tools/browser.mjs'
let site, browser
before(async () => {
  site = await serve()
  // No sound out of the laptop while testing.
  browser = await launch('--mute-audio', '--autoplay-policy=no-user-gesture-required')
})
after(async () => {
  await browser?.close()
  site?.close()
})
const own = (p) => p.asked.filter((u) => !u.startsWith(site.url) && !/^(data|blob|about):/.test(u))
test('the pages fit every width and ask nobody else for anything', async () => {
  for (const where of ['', 'docs/learn/', 'docs/install/', 'docs/thanks/', 'docs/decisions/']) {
    const p = await browser.page(site.url + where)
    for (const width of [320, 390, 768, 1280, 1920]) {
      await p.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false })
      await wait(120)
      assert.ok(await p.run('document.documentElement.scrollWidth <= innerWidth'), `${where || 'home'} scrolls sideways at ${width}`)
    }
    assert.deepEqual(own(p), [])
    assert.deepEqual(p.faults, [])
    assert.equal(await p.run(`[...document.querySelectorAll('h1')].filter((h) => h.checkVisibility()).length`), 1)
  }
})
test('links lead to a page and a heading that exist', async () => {
  const seen = new Map(),
    wanted = []
  const read = async (url) => {
    if (seen.has(url)) return
    const r = await fetch(url),
      html = r.ok ? await r.text() : ''
    seen.set(url, r.ok ? html : null)
    for (const [, href] of html.matchAll(/<a [^>]*?href="([^"]+)"/g)) {
      const to = new URL(href.replaceAll('&amp;', '&'), url)
      // The course is built apart and put beside the site when it is published.
      if (!to.href.startsWith(site.url) || to.href.startsWith(`${site.url}course/`)) continue
      const hash = decodeURIComponent(to.hash.slice(1))
      to.hash = ''
      wanted.push([url, to.href, hash])
      await read(to.href)
    }
  }
  await read(site.url)
  assert.ok(seen.size > 15)
  assert.deepEqual(wanted.filter(([, to, hash]) => !seen.get(to) || (hash && !seen.get(to).includes(`id="${hash}"`))), [])
})
test('the first screen says what it is and has both buttons on it', async () => {
  for (const [width, height] of [[1280, 720], [390, 740], [360, 640]]) {
    const p = await browser.page(site.url, { width, height })
    const low = await p.run(`Math.max(...[...document.querySelectorAll('.hero .btn')].map((b) => b.getBoundingClientRect().bottom))`)
    assert.ok(low <= height, `the buttons end at ${low} on a screen of ${width} by ${height}`)
    assert.ok((await p.run(`document.querySelector('.top').offsetHeight`)) < 100, `the header wraps at ${width}`)
  }
})
const light = `(c) => c.match(/[\\d.]+/g).slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)`
test('every part arrives, and it can be read', async () => {
  const p = await browser.page(site.url)
  assert.ok(await p.run(`document.documentElement.classList.contains('live')`))
  for (const id of await p.run(`[...document.querySelectorAll('section')].map((s) => s.id)`)) {
    await p.run(`document.getElementById('${id}').scrollIntoView({ behavior: 'instant' })`)
    await p.until(`[...document.querySelectorAll('#${id} [data-from]')].every((x) => x.classList.contains('here') || x.getBoundingClientRect().top > innerHeight * 0.88)`, 3000)
    const ratio = await p.run(`(() => {
      const light = ${light}, h = document.querySelector('#${id} :is(h1, h2)')
      let back = h
      while (getComputedStyle(back).backgroundColor === 'rgba(0, 0, 0, 0)') back = back.parentElement
      const [a, b] = [getComputedStyle(back).backgroundColor, getComputedStyle(h).color].map(light).sort((x, y) => y - x)
      return (a + 0.05) / (b + 0.05)
    })()`)
    assert.ok(ratio >= 4.5, `${id} has a contrast of ${ratio}`)
  }
  assert.deepEqual(p.faults, [])
})
test('one word takes four shapes, forwards and back', async () => {
  for (const [width, height] of [[1280, 800], [390, 760]]) {
    const p = await browser.page(site.url, { width, height, still: true })
    for (const i of [0, 1, 2, 3, 1]) {
      await p.run(`(() => { const r = document.querySelectorAll('.telling li')[${i}].getBoundingClientRect(); scrollTo({ top: scrollY + r.top - innerHeight * 0.6, behavior: 'instant' }) })()`)
      await p.until(`document.querySelector('.stage').dataset.at === '${i}'`, 2000)
      const [word, stage] = await p.run(`['.it', '.stage'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom] })`)
      assert.ok(word[0] >= stage[0] && word[1] <= stage[1] && word[2] >= stage[2] && word[3] <= stage[3], `the card leaves its place at ${i}, ${width} wide: ${word} in ${stage}`)
    }
  }
})
test('the rows of paintings pass each other', async () => {
  const p = await browser.page(site.url)
  const at = () => p.run(`[...document.querySelectorAll('.rowof li:first-child')].map((x) => x.getBoundingClientRect().left)`)
  await p.run(`document.querySelector('.rowof').scrollIntoView({ block: 'end', behavior: 'instant' })`)
  await wait(150)
  const [a, b] = await at()
  await p.run(`scrollBy({ top: 300, behavior: 'instant' })`)
  await wait(150)
  const [c, d] = await at()
  assert.ok(c < a - 50 && d > b + 50, `from ${a}, ${b} to ${c}, ${d}`)
})
test('without motion or without the script everything is simply there', async () => {
  const p = await browser.page(site.url, { still: true })
  assert.equal(await p.run(`[...document.querySelectorAll('[data-from]')].filter((x) => getComputedStyle(x).opacity !== '1').length`), 0)
})
test('a tapped word in the box is explained, and the box waits', async () => {
  const p = await browser.page(site.url)
  await p.until(`document.querySelectorAll('.line button.on').length > 1`, 5000)
  await p.run(`document.querySelector('.line button').click()`)
  assert.match(await p.run(`document.querySelector('.word').textContent`), /老板.*lǎobǎn.*shop owner/)
  await wait(900)
  assert.ok(await p.run(`document.querySelector('.word').checkVisibility()`))
  await p.run(`document.querySelector('.pause').click()`)
  await p.until(`document.querySelector('.line').textContent.includes('辣椒')`, 3000)
})
test('a missed question comes back, and the score counts first tries', async () => {
  const p = await browser.page(site.url)
  const pick = (right) => p.run(`[...document.querySelectorAll('.options button')].find((b) => b.dataset.right === '${right}').click()`)
  const next = () => p.run(`document.querySelector('.verdict button').click()`)
  await pick(false)
  assert.ok(await p.run(`document.querySelector('.verdict').classList.contains('no') && !!document.querySelector('.options .right')`))
  await next()
  for (let i = 0; i < 4; i++) {
    await pick(true)
    await next()
  }
  assert.match(await p.run(`document.querySelector('.ask').textContent`), /Which tone/)
  await pick(true)
  await next()
  assert.equal(await p.run(`document.querySelector('.ring b').textContent`), '4/5')
  assert.deepEqual(p.faults, [])
})
test('every clip and every character on the page exists', async () => {
  const p = await browser.page(site.url)
  await p.run(`document.querySelector('#write').scrollIntoView({ behavior: 'instant' })`)
  await p.until(`document.querySelectorAll('.sheet svg path').length > 5`, 5000)
  for (const c of '你好听懂吃茶') assert.ok((await fetch(`${site.url}strokes/${encodeURIComponent(c)}.json`)).ok, c)
  for (const c of ['line1', 'line2', 'line3', 'ma3', 'xiexie', 'tea']) assert.ok((await fetch(`${site.url}say/${c}.mp3`)).ok, c)
})
test('the search finds a heading and goes there', async () => {
  const p = await browser.page(site.url)
  await p.run(`document.querySelector('#find').click()`)
  await p.run(`(() => { const i = document.querySelector('#search input'); i.value = 'microphone float'; i.dispatchEvent(new Event('input')); i.value = 'restricted'; i.dispatchEvent(new Event('input')) })()`)
  await p.until(`[...document.querySelectorAll('#search li a')].some((a) => a.href.endsWith('/docs/trouble/#android-wont-let-it-float'))`)
  await p.run(`(() => { const i = document.querySelector('#search input'); i.value = 'zzzz'; i.dispatchEvent(new Event('input')) })()`)
  assert.match(await p.run(`document.querySelector('#search p').textContent`), /Nothing found/)
})
