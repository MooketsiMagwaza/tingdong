import { lines, type Word } from '../sample'
import { say } from './say'
const calm = matchMedia('(prefers-reduced-motion: reduce)')
/** The floating box, as in the app: Chinese while it is said, then pinyin and English. A tap on a word stops it to explain. */
export function captions(box: HTMLElement) {
  const line = box.querySelector<HTMLElement>('.line')!,
    en = box.querySelector<HTMLElement>('.en')!,
    word = box.querySelector<HTMLElement>('.word')!,
    hear = box.querySelector<HTMLButtonElement>('.hear')!,
    pause = box.querySelector<HTMLButtonElement>('.pause')!
  let at = 0,
    timer = 0,
    going = true
  const still = () => {
    clearTimeout(timer)
    going = false
    pause.textContent = 'Go on'
    line.classList.add('whole')
    for (const w of line.children) w.classList.add('on')
    en.classList.add('on')
  }
  function explain(b: HTMLButtonElement, [zh, pinyin, meaning, course]: Word) {
    still()
    for (const x of line.querySelectorAll('[aria-pressed]')) x.setAttribute('aria-pressed', String(x === b))
    const big = document.createElement('b'),
      how = document.createElement('i'),
      what = document.createElement('span')
    big.lang = 'zh-CN'
    big.textContent = zh
    how.textContent = pinyin
    what.textContent = meaning + (course ? '. In the course.' : '')
    word.replaceChildren(big, how, what)
    word.hidden = false
  }
  function show(i: number) {
    clearTimeout(timer)
    at = i % lines.length
    going = true
    pause.textContent = 'Pause'
    word.hidden = true
    line.classList.remove('whole')
    en.classList.remove('on')
    const it = lines[at]
    en.textContent = it.en
    line.replaceChildren(
      ...it.words.map((w) => {
        if (!w[1]) {
          const s = document.createElement('span')
          s.textContent = w[0]
          s.className = 'mark'
          return s
        }
        const b = document.createElement('button'),
          p = document.createElement('i'),
          z = document.createElement('b')
        p.textContent = w[1]
        z.textContent = w[0]
        z.lang = 'zh-CN'
        b.append(p, z)
        b.setAttribute('aria-pressed', 'false')
        if (w[3]) b.className = 'known'
        b.onclick = () => explain(b, w)
        return b
      }),
    )
    const all = [...line.children]
    if (calm.matches) {
      still()
      return
    }
    let n = 0
    const next = () => {
      if (n < all.length) {
        all[n++].classList.add('on')
        timer = window.setTimeout(next, 330)
      } else {
        line.classList.add('whole')
        en.classList.add('on')
        timer = window.setTimeout(() => show(at + 1), 3600)
      }
    }
    timer = window.setTimeout(next, 300)
  }
  hear.onclick = () => {
    still()
    say(lines[at].say)
  }
  pause.onclick = () => (going ? still() : show(at + 1))
  // Nobody is watching a box that has scrolled away.
  new IntersectionObserver(([e]) => {
    if (!going) return
    if (e.isIntersecting) show(at)
    else clearTimeout(timer)
  }).observe(box)
}
