import { useEffect, useState } from 'react'

export function useHash() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash
}

export const PLAN_KEY = 'malika-plan'
// Dipakai halaman artikel: simpan tujuan, lalu buka formulir di beranda.
export function startPlan(place: string, source: string, vehicle = '') {
  try { sessionStorage.setItem(PLAN_KEY, JSON.stringify({ place, source, vehicle })) } catch { /* abaikan */ }
  window.location.hash = '#rencana'
}
