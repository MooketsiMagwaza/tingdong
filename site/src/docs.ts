import { getCollection } from 'astro:content'
export const source = 'https://github.com/MooketsiMagwaza/tingdong'
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
/** The menu, in reading order. A decision is added by itself. */
const menu: [string, [string, string, string][]][] = [
  ['Start', [
    ['learn', 'docs/guide/learn.md', 'Learn with the course'],
    ['captions', 'docs/guide/captions.md', 'Captions over a video'],
    ['install', 'README.md', 'Install the captions'],
    ['trouble', 'docs/guide/trouble.md', 'When something is wrong'],
  ]],
  ['How it works', [
    ['architecture', 'docs/ARCHITECTURE.md', 'Architecture'],
    ['privacy', 'docs/SECURITY.md', 'Privacy'],
    ['decisions', 'docs/decisions/README.md', 'Decisions'],
    ['testing', 'docs/TESTING.md', 'Testing'],
  ]],
  ['Project', [
    ['changelog', 'CHANGELOG.md', 'What’s new'],
    ['roadmap', 'ROADMAP.md', 'Roadmap'],
    ['devlog', 'docs/DEVLOG.md', 'Dev log'],
    ['versions', 'docs/VERSIONS.md', 'Versions and names'],
    ['contributing', 'CONTRIBUTING.md', 'Contributing'],
    ['thanks', 'THIRD_PARTY.md', 'Made with'],
  ]],
]
export type Doc = { slug: string; file: string; name: string; group: string; title: string; html: string; heads: { id: string; text: string }[] }
const plain = (html: string) =>
  html.replace(/<[^>]+>/g, '').replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
function resolve(from: string, to: string) {
  return new URL(to, 'file:///' + from).pathname.slice(1)
}
let done: Promise<Doc[]> | undefined
export const docs = () => (done ??= load())
async function load() {
  const all = new Map((await getCollection('docs')).map((d) => [d.id, d.rendered!.html])),
    list = menu.flatMap(([group, items]) => items.map(([slug, file, name]) => ({ slug, file, name, group })))
  for (const file of [...all.keys()].filter((f) => /^docs\/decisions\/\d/.test(f)).sort()) {
    const slug = 'decisions/' + file.slice(15, -3)
    list.push({ slug, file, name: plain(all.get(file)!.match(/<h1[^>]*>(.*?)<\/h1>/s)![1]), group: '' })
  }
  const slugs = new Map(list.map((d) => [d.file, d.slug]))
  return list.map((d): Doc => {
    let html = all.get(d.file)
    if (!html) throw Error(d.file + ' is missing')
    if (d.slug === 'install') {
      const from = html.search(/<h2 id="install-the-captions"/),
        to = html.indexOf('<h2', from + 4)
      if (from < 0 || to < 0) throw Error('The README has no part about installing')
      html = html.slice(from, to).replace(/<h2([^>]*)>(.*?)<\/h2>/s, '<h1$1>$2</h1>')
    }
    html = html
      // Drawings in the README are for GitHub; the site has its own.
      .replace(/<img[^>]*>/g, '')
      .replace(/<pre[^>]*data-language="mermaid"[^>]*>.*?<\/pre>/gs, `<p><a href="${source}/blob/main/${d.file}">See the diagram on GitHub</a></p>`)
      .replace(/<table>/g, '<div class="table"><table>')
      .replace(/<\/table>/g, '</table></div>')
      .replace(/(<a [^>]*href=")([^"]+)"/g, (whole, start, href) => {
        if (/^(https?:|mailto:|#)/.test(href)) return whole
        const [path, hash] = href.split('#'),
          file = resolve(d.file, path).replace(/\/$/, ''),
          slug = slugs.get(file) ?? slugs.get(file + '/README.md')
        return `${start}${slug ? `${base}docs/${slug}/` : `${source}/blob/main/${file}`}${hash ? '#' + hash : ''}"`
      })
    const heads = [...html.matchAll(/<h2 id="([^"]+)"[^>]*>(.*?)<\/h2>/gs)].map(([, id, text]) => ({ id, text: plain(text) }))
    return { ...d, title: plain(html.match(/<h1[^>]*>(.*?)<\/h1>/s)![1]), html, heads }
  })
}
/** Every heading with the words under it, for the search. */
export const words = async () =>
  (await docs()).flatMap((d) =>
    d.html.split(/(?=<h[1-3][ >])/).flatMap((part) => {
      const head = part.match(/^<h[1-3][^>]*?(?: id="([^"]*)")?[^>]*>(.*?)<\/h[1-3]>/s)
      return head ? [{ page: d.name, name: plain(head[2]), url: `${base}docs/${d.slug}/${part.startsWith('<h1') ? '' : '#' + head[1]}`, text: plain(part.slice(head[0].length)).replace(/\s+/g, ' ').trim() }] : []
    }),
  )
