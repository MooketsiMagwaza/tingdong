import { questions } from '../sample'
import { say } from './say'
const RIGHT = ['Yes.', 'That’s it.', 'Good ear.', 'You read that.', 'And that was a whole sentence.']
/** Five questions, marked the way the course does it. What you miss comes back once. */
export function lesson(box: HTMLElement) {
  const ask = box.querySelector<HTMLElement>('.ask')!,
    zh = box.querySelector<HTMLElement>('.zh')!,
    hear = box.querySelector<HTMLButtonElement>('.hear')!,
    options = box.querySelector<HTMLElement>('.options')!,
    verdict = box.querySelector<HTMLElement>('.verdict')!,
    said = verdict.querySelector('strong')!,
    why = verdict.querySelector('span')!,
    next = verdict.querySelector('button')!,
    bar = box.querySelector<HTMLElement>('.bar i')!,
    end = box.querySelector<HTMLElement>('.end')!,
    body = box.querySelector<HTMLElement>('.body')!
  let queue: number[] = [],
    missed = new Set<number>(),
    step = 0
  function show() {
    const q = questions[queue[step]]
    bar.style.scale = `${step / queue.length} 1`
    if (!q) {
      const n = questions.length - missed.size,
        ring = end.querySelector<SVGCircleElement>('circle:last-of-type')!
      body.hidden = true
      end.hidden = false
      end.querySelector('b')!.textContent = `${n}/${questions.length}`
      ring.style.strokeDashoffset = String(1 - n / questions.length)
      end.querySelector('p')!.textContent = missed.size ? `First try: ${n} of ${questions.length}. What you missed came round again, as it would in the course.` : 'All five at the first try. The course would now ask you something harder.'
      end.querySelector('button')!.focus({ preventScroll: true })
      return
    }
    ask.textContent = q.ask
    zh.hidden = !q.zh
    zh.textContent = q.zh ?? ''
    hear.hidden = !q.say
    hear.onclick = () => say(q.say!)
    verdict.hidden = true
    const order = q.options.map((_, i) => i)
    // The tones keep their order; anything else moves, so the place can't be remembered.
    if (queue[step] > 0) order.sort((a, b) => ((a * 7 + step * 3) % 5) - ((b * 7 + step * 3) % 5))
    options.replaceChildren(
      ...order.map((i) => {
        const b = document.createElement('button')
        b.textContent = q.options[i]
        if (/[一-龥]/.test(q.options[i])) b.lang = 'zh-CN'
        b.dataset.right = String(i === q.right)
        b.onclick = () => answer(b, i === q.right)
        return b
      }),
    )
  }
  function answer(b: HTMLButtonElement, ok: boolean) {
    const id = queue[step]
    for (const x of options.querySelectorAll('button')) {
      x.disabled = true
      if (x.dataset.right === 'true') x.classList.add('right')
    }
    if (!ok) b.classList.add('wrong')
    if (!ok && !missed.has(id)) queue.push(id)
    if (!ok) missed.add(id)
    verdict.className = 'verdict ' + (ok ? 'ok' : 'no')
    said.textContent = ok ? RIGHT[id] : 'Not this time.'
    why.textContent = questions[id].why
    verdict.hidden = false
    next.focus({ preventScroll: true })
  }
  const begin = () => {
    queue = questions.map((_, i) => i)
    missed = new Set()
    step = 0
    end.hidden = true
    body.hidden = false
    show()
  }
  next.onclick = () => {
    step++
    show()
  }
  end.querySelector('button')!.onclick = begin
  begin()
}
