const player = typeof Audio === 'undefined' ? undefined : new Audio()
/** Plays one clip, and stops the one before. */
export async function say(name: string) {
  if (!player) return
  player.src = `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}say/${name}.mp3`
  await player.play().catch(() => {})
}
