import { dayKey, dueCards, get, sample, set, today } from './store'

/** Shows today's reminder once, if the time has passed and today's goal isn't met. */
async function tick() {
  const s = get()
  if (sample || !s.remind.on || !('Notification' in window) || Notification.permission !== 'granted') return
  const [h, m] = s.remind.time.split(':').map(Number)
  const now = new Date(), k = dayKey()
  if (s.remind.lastShown === k || now.getHours() * 60 + now.getMinutes() < h * 60 + m || today(s).xp >= s.goal) return
  set({ remind: { ...s.remind, lastShown: k } })
  await show()
}
export async function show() {
  const n = dueCards(get()).length
  const body = n ? `${n} card${n === 1 ? ' is' : 's are'} ready to review.` : 'One short lesson keeps your streak going.'
  const opts = { body, icon: `${import.meta.env.BASE_URL}icon-192.png`, tag: 'tingdong-daily' }
  const reg = await navigator.serviceWorker?.getRegistration()
  if (reg) await reg.showNotification('慢慢来 · Time for Chinese', opts)
  else new Notification('慢慢来 · Time for Chinese', opts)
}
export function startReminders() { void tick(); setInterval(() => void tick(), 30_000); document.addEventListener('visibilitychange', () => void tick()) }

export async function enable(): Promise<boolean> {
  if (!('Notification' in window)) return false
  const ok = (await Notification.requestPermission()) === 'granted'
  set((s) => ({ remind: { ...s.remind, on: ok } }))
  return ok
}

/** A daily calendar event: this one rings even when the app is closed. */
export function calendarFile(time: string) {
  const [h, m] = time.split(':'), d = dayKey().replaceAll('-', '')
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tingdong//EN', 'BEGIN:VEVENT', 'UID:tingdong-daily@local', `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${d}T${h}${m}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', 'SUMMARY:Chinese with Tingdong', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Time for Chinese', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'tingdong-daily.ics'; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
