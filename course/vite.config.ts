import react from '@vitejs/plugin-react'
import { readdirSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** A list of every sound, stroke and book page, for src/offline.ts to collect once the app is running. */
const files: Plugin = {
  name: 'course-files', apply: 'build',
  generateBundle() {
    const list = ['audio', 'people', 'syllables', 'strokes', 'library', 'culture', 'scenes'].flatMap((d) => (readdirSync(`public/${d}`, { recursive: true }) as string[]).filter((f) => /\.\w+$/.test(f)).map((f) => `${d}/${f}`))
    this.emitFile({ type: 'asset', fileName: 'files.json', source: JSON.stringify(list) })
  },
}
export default defineConfig({
  // The words change more often than the libraries, and the screens more often than both. Apart, an update downloads only what changed.
  build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'data', test: /src[\\/]data[\\/]/ }, { name: 'libs', test: /node_modules/ }] } } } },
  plugins: [react(), files, VitePWA({
    registerType: 'autoUpdate',
    manifest: {
      name: 'Tingdong 听懂', short_name: 'Tingdong', description: 'Learn Chinese a little at a time', display: 'standalone', orientation: 'portrait',
      theme_color: '#f5eee2', background_color: '#f5eee2',
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    },
    workbox: {
      // The app itself. The sounds are a hundred times as many files, and nobody should wait for them.
      globPatterns: ['*.{html,svg,png,json}', 'assets/*', 'fonts/*'],
      runtimeCaching: [{ urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/(audio|people|syllables|strokes|library|culture|scenes)\//.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'course', rangeRequests: true, cacheableResponse: { statuses: [200] } } }, { urlPattern: /^https:\/\/i\.ytimg\.com\//, handler: 'StaleWhileRevalidate', options: { cacheName: 'thumbs', expiration: { maxEntries: 80 } } }],
    },
  })],
})
