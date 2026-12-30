/** The page takes on the colour of the part you are reading. It comes in the way sound is drawn: bars that rise until they fill the screen. */
type Wave = { field: string; up: boolean; start: number }
const LENGTH = 800
const swing = (x: number) => 0.5 + 0.5 * Math.sin(x * 1.7) * Math.cos(x * 0.6 + 1)
export function tide(canvas: HTMLCanvasElement, parts: HTMLElement[]) {
  const root = document.documentElement,
    g = canvas.getContext('2d')!,
    calm = matchMedia('(prefers-reduced-motion: reduce)'),
    tint = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
  let here: HTMLElement | undefined,
    now = '',
    base = '',
    top = 0,
    waves: Wave[] = [],
    frame = 0
  function paint(t: number) {
    const w = canvas.width,
      h = canvas.height,
      done = waves.findLastIndex((v) => t - v.start >= LENGTH)
    if (done >= 0) {
      base = waves[done].field
      waves = waves.slice(done + 1)
    }
    g.clearRect(0, 0, w, h)
    if (!waves.length) return
    g.fillStyle = base
    g.fillRect(0, 0, w, h)
    const n = Math.max(12, Math.round(w / 46)),
      step = w / n
    for (const v of waves) {
      const part = Math.max(0, (t - v.start) / LENGTH)
      g.fillStyle = v.field
      for (let i = 0; i < n; i++) {
        // Each bar starts a little later than its neighbour's loudest, and all of them arrive together.
        const own = Math.min(1, Math.max(0, part * 1.55 - swing(i) * 0.5)),
          ease = 1 - (1 - own) ** 3,
          high = ease * (h + step),
          // Thin at first, and touching once they are up.
          wide = step * (0.5 + 0.5 * Math.min(1, part * 1.4)) + 1
        if (high <= 0) continue
        g.beginPath()
        g.roundRect(i * step + (step - wide) / 2, v.up ? h - high : -step, wide, high + step, wide / 2)
        g.fill()
      }
    }
    frame = requestAnimationFrame(paint)
  }
  function look() {
    const line = innerHeight * 0.55,
      part = parts.findLast((p) => p.getBoundingClientRect().top <= line) ?? parts[0],
      theme = part.dataset.theme!,
      up = scrollY >= top
    top = scrollY
    if (part !== here) {
      here = part
      for (const a of document.querySelectorAll<HTMLAnchorElement>('.rail a')) {
        if (a.hash === '#' + part.id) a.setAttribute('aria-current', 'true')
        else a.removeAttribute('aria-current')
      }
    }
    if (theme === now) return
    const field = part.dataset.field!
    if (now && !calm.matches) {
      waves.push({ field, up, start: performance.now() })
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(paint)
    } else {
      base = field
      waves = []
    }
    now = root.dataset.theme = theme
    if (tint) tint.content = field
  }
  const size = () => {
    canvas.width = innerWidth
    canvas.height = innerHeight
    look()
  }
  addEventListener('scroll', look, { passive: true })
  addEventListener('resize', size)
  size()
  root.classList.add('live')
}
