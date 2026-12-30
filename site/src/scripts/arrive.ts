/** Things on the home page arrive from the side they belong to, once. Without this script, or for somebody who wants less motion, they are simply there. */
export function arrive(page: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const seen = new IntersectionObserver(
    (all) => {
      for (const e of all) {
        if (!e.isIntersecting) continue
        e.target.classList.add('here')
        seen.unobserve(e.target)
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  )
  for (const x of page.querySelectorAll<HTMLElement>('[data-from]')) {
    // What is on the screen already stays where it is.
    if (x.getBoundingClientRect().top < innerHeight * 0.9) x.classList.add('here')
    else seen.observe(x)
  }
  document.documentElement.classList.add('live')
}
/** One word goes through the whole app: the same card takes four shapes while the text goes by. */
export function journey(box: HTMLElement) {
  const steps = [...box.querySelectorAll<HTMLElement>('.telling li')],
    stage = box.querySelector<HTMLElement>('.stage')!
  let asked = 0
  const look = () => {
    asked = 0
    const small = innerWidth <= 900,
      line = innerHeight * (small ? 0.86 : 0.62),
      at = Math.max(0, steps.findLastIndex((s) => s.getBoundingClientRect().top <= line))
    if (stage.dataset.at === String(at)) return
    stage.dataset.at = String(at)
    steps.forEach((s, i) => s.classList.toggle('now', i === at))
  }
  const ask = () => (asked ||= requestAnimationFrame(look))
  addEventListener('scroll', ask, { passive: true })
  addEventListener('resize', ask)
  look()
}
