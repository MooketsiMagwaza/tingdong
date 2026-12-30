import { defineConfig } from 'astro/config'
export default defineConfig({
  site: 'https://mooketsimagwaza.github.io',
  base: '/tingdong',
  trailingSlash: 'always',
  // The pictures and two of the fonts are the ones the README and the app use.
  vite: { server: { fs: { allow: ['..'] } } },
})
