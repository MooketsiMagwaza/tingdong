import { phone } from './phone.ts'

let el: HTMLAudioElement | null = null
let token = 0
let speed = 1
/** The learner's own pace, on top of each button's. */
export const setSpeed = (n: number) => { speed = n }

/** Plays bundled clips one after another. A bare id is a course clip; one with a slash is a path, such as `syllables/ma1`. Resolves when finished or replaced by a newer call. */
export async function play(ids: string | string[], rate = 1): Promise<void> {
  const mine = ++token
  el ??= new Audio()
  for (const id of Array.isArray(ids) ? ids : [ids]) {
    if (mine !== token) return
    el.src = `${import.meta.env.BASE_URL}${id.includes('/') ? id : `audio/${id}`}.mp3`
    el.playbackRate = el.defaultPlaybackRate = rate * speed
    await new Promise<void>((done) => {
      const a = el!
      const end = () => { a.removeEventListener('ended', end); a.removeEventListener('error', end); a.removeEventListener('pause', end); done() }
      a.addEventListener('ended', end); a.addEventListener('error', end)
      a.play().then(() => a.addEventListener('pause', end), end)
    })
  }
}
/** A clip when there is one. Words from videos have none, so the device reads them. */
export async function say(a: string, text: string, rate = 1) {
  if (a) return play(a, rate)
  stop()
  if (phone) return phone.say(text)
  if (!('speechSynthesis' in window)) return
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = 0.9 * rate * speed
  speechSynthesis.cancel(); speechSynthesis.speak(u)
}
export function stop() { token++; el?.pause() }

/** Short synthesised cues, so there are no extra files to load. */
let ctx: AudioContext | null = null
export function cue(kind: 'right' | 'wrong' | 'done') {
  try {
    ctx ??= new AudioContext()
    const seq = kind === 'right' ? [660, 880] : kind === 'wrong' ? [220, 175] : [523, 659, 784, 1047]
    seq.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.09
      o.type = 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.24)
    })
  } catch { /* sound is optional */ }
}
