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
createRoot(document.getElementById('root')!).render(<MotionConfig reducedMotion="user"><App /></MotionConfig>)
