import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'

const NAV = 'mtu-nav'

export function useHash() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    window.addEventListener(NAV, on)
    return () => { window.removeEventListener('hashchange', on); window.removeEventListener(NAV, on) }
  }, [])
  return hash
}

export function usePath() {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const on = () => setPath(window.location.pathname)
    window.addEventListener('popstate', on)
    window.addEventListener(NAV, on)
    return () => { window.removeEventListener('popstate', on); window.removeEventListener(NAV, on) }
  }, [])
  return path
}

// Pindah halaman tanpa memuat ulang (alamat biasa, bukan #).
export function go(url: string) {
  const u = new URL(url, window.location.origin)
  window.history.pushState(null, '', u.pathname + u.search + u.hash)
  window.dispatchEvent(new Event(NAV))
  setTimeout(() => {
    const el = u.hash ? document.getElementById(u.hash.slice(1)) : null
    if (el) el.scrollIntoView(); else window.scrollTo({ top: 0 })
  }, 60)
}

// Dipasang di <a href="/..."> internal: klik biasa = pindah halaman mulus; klik-tengah/Ctrl tetap normal.
export function navClick(e: MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = e.currentTarget
  if (a.target && a.target !== '_self') return
  const u = new URL(a.href, window.location.href)
  if (u.origin !== window.location.origin) return
  e.preventDefault()
  go(u.pathname + u.search + u.hash)
}

export const PLAN_KEY = 'malika-plan'
// Dipakai halaman artikel/golongan: simpan tujuan, lalu buka formulir di beranda.
export function startPlan(place: string, source: string, vehicle = '') {
  try { sessionStorage.setItem(PLAN_KEY, JSON.stringify({ place, source, vehicle })) } catch { /* abaikan */ }
  go('/#rencana')
}
