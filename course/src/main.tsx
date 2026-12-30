import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource/dm-serif-display/latin.css'
import '@fontsource/dm-serif-display/latin-ext.css'
import '@fontsource/patrick-hand/latin.css'
import '@fontsource/patrick-hand/latin-ext.css'
import { MotionConfig } from 'motion/react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { collect } from './offline'
import { phone } from './phone'
import { startReminders } from './remind'
import './styles.css'

// Inside the Android app the files are already on the phone.
if (!phone) registerSW({ immediate: true })
startReminders()
if (import.meta.env.PROD && !phone) void collect()
// The phone's text size enlarges letters but nothing a style sheet could ask about, so a line of text is measured.
const line = document.createElement('i'); line.style.cssText = 'position:absolute;visibility:hidden;font:100px/1 sans-serif'; line.textContent = 'a'
document.body.append(line); document.documentElement.classList.toggle('large', line.offsetHeight > 115); line.remove()
createRoot(document.getElementById('root')!).render(<MotionConfig reducedMotion="user"><App /></MotionConfig>)
// In the Android app the page runs under the clock. Once something is scrolled, a strip keeps the two apart.
if (phone) addEventListener('scroll', (e) => { const t = e.target === document ? document.scrollingElement! : (e.target as Element); if (t.clientHeight > innerHeight / 2) document.documentElement.classList.toggle('scrolled', t.scrollTop > 30) }, { capture: true, passive: true })
