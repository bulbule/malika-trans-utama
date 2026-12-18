import { supabase } from './supabase'

// Statistik pengunjung sederhana tanpa cookie dan tanpa alamat IP:
// hanya ID acak di perangkat, halaman yang dibuka, asal tautan, dan jenis perangkat.
const VID = 'mtu-vid'
const SEEN = 'mtu-seen'
export const NO_TRACK = 'mtu-no-track'

function visitorId() {
  try {
    let v = localStorage.getItem(VID)
    if (!v) {
      v = (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^a-zA-Z0-9-]/g, '')
      localStorage.setItem(VID, v)
    }
    return v
  } catch { return '' }
}

export function pathFromHash(hash: string): string | null {
  if (hash.startsWith('#/admin')) return null
  const m = hash.match(/^#\/(armada|inspirasi)(\/[^?#]*)?/)
  return m ? `/${m[1]}${m[2] ?? ''}`.replace(/\/$/, '') || '/' : '/'
}

export function trackView(hash: string) {
  try {
    const path = pathFromHash(hash)
    if (!path || localStorage.getItem(NO_TRACK) === '1') return
    if (navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return
    const seen = new Set<string>(JSON.parse(sessionStorage.getItem(SEEN) ?? '[]'))
    if (seen.has(path)) return
    seen.add(path)
    sessionStorage.setItem(SEEN, JSON.stringify([...seen]))
    const visitor = visitorId()
    if (!visitor) return
    let referrer = ''
    try { const h = new URL(document.referrer).hostname.replace(/^www\./, ''); if (h && h !== location.hostname.replace(/^www\./, '')) referrer = h } catch { /* tanpa referrer */ }
    const w = window.innerWidth
    const device = w < 768 ? 'HP' : w < 1100 ? 'Tablet' : 'Komputer'
    void supabase.from('page_views').insert({ visitor, path: path.slice(0, 200), referrer: referrer.slice(0, 120), device }).then(() => {}, () => {})
  } catch { /* abaikan */ }
}
