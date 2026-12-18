// Memperbarui judul & tag pratinjau saat pindah halaman (versi statis dibuat saat build).
const SITE = 'https://garasibusmalika.com'
const q = (sel: string) => document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(sel)
function set(sel: string, make: () => HTMLElement, attr: 'content' | 'href', value: string) {
  let el = q(sel) as HTMLElement | null
  if (!el) { el = make(); document.head.appendChild(el) }
  el.setAttribute(attr, value)
}
const meta = (key: 'name' | 'property', name: string) => () => { const m = document.createElement('meta'); m.setAttribute(key, name); return m }

let defaults: { title: string; description: string } | null = null
export function applyMeta(o: { title?: string; description?: string; image?: string; path: string }) {
  if (!defaults) defaults = { title: document.title, description: q('meta[name="description"]')?.getAttribute('content') ?? '' }
  const title = o.title ?? defaults.title
  const description = o.description ?? defaults.description
  document.title = title
  const url = SITE + (o.path === '/' || o.path.endsWith('/') ? o.path : o.path + '/')
  set('meta[name="description"]', meta('name', 'description'), 'content', description)
  set('meta[property="og:title"]', meta('property', 'og:title'), 'content', title)
  set('meta[property="og:description"]', meta('property', 'og:description'), 'content', description)
  set('meta[property="og:url"]', meta('property', 'og:url'), 'content', url)
  set('link[rel="canonical"]', () => { const l = document.createElement('link'); l.rel = 'canonical'; return l }, 'href', url)
  if (o.image) {
    set('meta[property="og:image"]', meta('property', 'og:image'), 'content', o.image)
    set('meta[name="twitter:image"]', meta('name', 'twitter:image'), 'content', o.image)
  }
}
