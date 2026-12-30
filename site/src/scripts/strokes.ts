import HanziWriter from 'hanzi-writer'
import { characters } from '../sample'
/** Watch a character being written, or write it with a finger. */
export function strokes(box: HTMLElement) {
  const paper = box.querySelector<HTMLElement>('.sheet')!,
    note = box.querySelector<HTMLElement>('.note')!,
    base = import.meta.env.BASE_URL.replace(/\/?$/, '/'),
    picks = [...box.querySelectorAll<HTMLButtonElement>('.pick button')],
    size = paper.clientWidth
  let at = 0
  const w = HanziWriter.create(paper, characters[0].c, {
    width: size,
    height: size,
    padding: size * 0.06,
    strokeColor: '#1b1918',
    outlineColor: '#e2d8c6',
    drawingColor: '#1b1918',
    drawingWidth: size * 0.075,
    highlightColor: '#f05a1a',
    strokeAnimationSpeed: 1.1,
    delayBetweenStrokes: 160,
    charDataLoader: (c, done, fail) => {
      fetch(`${base}strokes/${encodeURIComponent(c)}.json`)
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then(done, fail)
    },
  })
  const watch = async () => {
    w.cancelQuiz()
    note.textContent = characters[at].hook
    await w.animateCharacter()
  }
  picks.forEach((b, i) => {
    b.onclick = async () => {
      at = i
      for (const x of picks) x.setAttribute('aria-pressed', String(x === b))
      box.querySelector('.how')!.textContent = `${characters[i].p}, ${characters[i].g}`
      w.cancelQuiz()
      await w.setCharacter(characters[i].c)
      watch()
    }
  })
  box.querySelector<HTMLButtonElement>('.watch')!.onclick = watch
  box.querySelector<HTMLButtonElement>('.write')!.onclick = () => {
    note.textContent = 'Follow the pale shape, one stroke at a time.'
    w.quiz({
      showHintAfterMisses: 2,
      onMistake: () => (note.textContent = 'Not that one. Start where the brush would.'),
      onCorrectStroke: (s) => (note.textContent = s.strokesRemaining ? `Good. ${s.strokesRemaining} to go.` : ''),
      onComplete: (s) => (note.textContent = s.totalMistakes ? `Written, with ${s.totalMistakes} slip${s.totalMistakes > 1 ? 's' : ''}. Once more without?` : `${characters[at].c}, without a slip.`),
    })
  }
  watch()
}
