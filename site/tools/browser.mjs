// Serves the built site and drives it in Chromium over DevTools, with nothing but Node.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
export const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json' }
export async function serve(root = new URL('../dist/', import.meta.url).pathname) {
  const server = http.createServer((q, r) => {
    let p = path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/tingdong/, '')
    if (p.endsWith('/')) p += 'index.html'
    fs.readFile(path.join(root, p), (e, b) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'text/plain' }).end(b)))
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return { url: `http://127.0.0.1:${server.address().port}/tingdong/`, close: () => server.close() }
}
export async function launch(...flags) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'site-')),
    child = spawn(process.env.CHROMIUM ?? 'chromium', ['--headless=new', '--hide-scrollbars', '--remote-debugging-port=0', '--user-data-dir=' + home, ...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const port = await new Promise((ok, no) => {
    let said = ''
    child.stderr.on('data', (d) => {
      const m = (said += d).match(/127\.0\.0\.1:(\d+)/)
      if (m) ok(m[1])
    })
    child.on('error', no)
    child.on('exit', () => no(Error('Chromium stopped: ' + said.slice(-400))))
  })
  return {
    async page(url, { width = 1280, height = 800, scale = 1, still = false } = {}) {
      const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(),
        ws = new WebSocket(tab.webSocketDebuggerUrl),
        calls = new Map(),
        faults = [],
        asked = []
      await new Promise((r) => (ws.onopen = r))
      let id = 0
      ws.onmessage = (m) => {
        const d = JSON.parse(m.data)
        if (d.id) calls.get(d.id)?.(d)
        if (d.method === 'Runtime.exceptionThrown') faults.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text)
        if (d.method === 'Network.requestWillBeSent') asked.push(d.params.request.url)
      }
      const send = (method, params = {}) => new Promise((r) => (calls.set(++id, r), ws.send(JSON.stringify({ id, method, params }))))
      for (const d of ['Runtime', 'Page', 'Network']) await send(d + '.enable')
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false })
      await send('Emulation.setFocusEmulationEnabled', { enabled: true })
      if (still) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      const run = async (expression) => {
        const { result } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true })
        if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? 'failed: ' + expression)
        return result.result.value
      }
      await send('Page.navigate', { url })
      await wait(900)
      return {
        send,
        run,
        faults,
        asked,
        async until(expression, ms = 10000) {
          for (const end = Date.now() + ms; Date.now() < end; await wait(100)) if (await run(expression)) return
          throw Error('never true: ' + expression)
        },
        async shot(file, full = false) {
          const { result } = await send('Page.captureScreenshot', { captureBeyondViewport: full })
          fs.writeFileSync(file, Buffer.from(result.data, 'base64'))
        },
      }
    },
    async close() {
      child.removeAllListeners('exit')
      const gone = new Promise((r) => child.on('exit', r))
      child.kill()
      await gone
      fs.rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
    },
  }
}
