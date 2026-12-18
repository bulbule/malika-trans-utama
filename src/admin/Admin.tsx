import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { useHash } from '../lib/route'
import { Brand } from '../ui'
import { Card, Label, Toaster, btnCls, btnPrimary, errText, inputCls } from './ui'
import Overview from './Overview'
import Bookings from './Bookings'
import { NO_TRACK } from '../lib/track'
import Fleet from './Fleet'
import Gallery from './Gallery'
import Rates from './Rates'
import Destinations from './Destinations'
import Articles from './Articles'
import Account from './Account'

const tabs = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'pesanan', label: 'Pesanan Masuk' },
  { id: 'armada', label: 'Armada' },
  { id: 'galeri', label: 'Galeri' },
  { id: 'harga', label: 'Harga' },
  { id: 'destinasi', label: 'Destinasi' },
  { id: 'artikel', label: 'Artikel' },
  { id: 'akun', label: 'Akun' },
] as const

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setError(/invalid login/i.test(error.message) ? 'Email atau password salah.' : errText(error))
  }
  return <div className="grid min-h-screen place-items-center bg-cream px-4">
    <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
      <Brand onHome={() => { window.location.hash = '#beranda' }}/>
      <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight">Masuk Admin</h1>
      <p className="mt-1 text-sm text-muted">Khusus pengelola website Malika Trans Utama.</p>
      <Label text="Email" className="mt-4"><input className={inputCls} type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)}/></Label>
      <Label text="Password" className="mt-3"><input className={inputCls} type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)}/></Label>
      {error && <p role="alert" className="mt-3 text-sm font-bold text-[#a8102a]">{error}</p>}
      <button className={`${btnPrimary} mt-5 w-full`} disabled={busy}>{busy ? 'Masuk…' : 'Masuk'}</button>
      <a href="#beranda" className="mt-4 block text-center text-sm font-bold text-brand-blue hover:underline">← Kembali ke website</a>
    </form>
  </div>
}

export default function Admin() {
  const hash = useHash()
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [isAdmin, setIsAdmin] = useState<boolean | undefined>(undefined)
  const [newCount, setNewCount] = useState(0)
  const tab = tabs.find(t => hash.startsWith(`#/admin/${t.id}`))?.id ?? 'ringkasan'

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    setIsAdmin(undefined)
    if (!session) return
    supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle().then(({ data }) => setIsAdmin(!!data), () => setIsAdmin(false))
  }, [session?.user.id])

  useEffect(() => {
    if (isAdmin) try { localStorage.setItem(NO_TRACK, '1') } catch { /* abaikan */ }
  }, [isAdmin])

  useEffect(() => {
    if (!isAdmin) return
    supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'baru').then(({ count }) => setNewCount(count ?? 0))
  }, [isAdmin, tab])

  if (session === undefined || (session && isAdmin === undefined)) return <p className="p-10 text-center text-muted">Memuat…</p>
  if (!session) return <><Login/><Toaster/></>
  if (!isAdmin) return <div className="grid min-h-screen place-items-center bg-cream px-4"><Card className="max-w-md text-center">
    <h1 className="font-display text-xl font-extrabold">Akun belum terdaftar sebagai admin</h1>
    <p className="mt-2 text-sm text-muted">Login sebagai {session.user.email} berhasil, tetapi akun ini belum diberi akses admin. Hubungi pengelola website.</p>
    <button className={`${btnCls} mt-4`} onClick={() => supabase.auth.signOut()}>Keluar</button>
  </Card></div>

  return <div className="min-h-screen bg-cream text-ink">
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div><p className="font-display text-lg font-extrabold leading-tight">Dashboard Admin</p><p className="text-xs text-[#c9d3ff]">Malika Trans Utama · {session.user.email}</p></div>
        <div className="flex gap-2"><a href="#beranda" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-lg border border-white/40 px-3 text-sm font-bold hover:bg-white/10">Lihat website</a><button className="min-h-10 rounded-lg border border-white/40 px-3 text-sm font-bold hover:bg-white/10" onClick={() => supabase.auth.signOut()}>Keluar</button></div>
      </div>
    </header>
    <nav aria-label="Menu admin" className="sticky top-0 z-10 border-b border-line bg-white">
      <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2">
        {tabs.map(t => <a key={t.id} href={`#/admin/${t.id}`} aria-current={tab === t.id ? 'page' : undefined} className={`relative inline-flex min-h-12 shrink-0 items-center gap-1.5 px-3 text-sm font-bold ${tab === t.id ? 'text-brand-blue after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-brand-red' : 'text-muted hover:text-ink'}`}>{t.label}{t.id === 'pesanan' && newCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-brand-red px-1.5 text-xs font-extrabold text-white">{newCount}</span>}</a>)}
      </div>
    </nav>
    <main className="mx-auto max-w-5xl px-4 py-6">
      {tab === 'ringkasan' && <Overview/>}
      {tab === 'pesanan' && <Bookings onChange={setNewCount}/>}
      {tab === 'armada' && <Fleet/>}
      {tab === 'galeri' && <Gallery/>}
      {tab === 'harga' && <Rates/>}
      {tab === 'destinasi' && <Destinations/>}
      {tab === 'artikel' && <Articles/>}
      {tab === 'akun' && <Account email={session.user.email ?? ''}/>}
    </main>
    <Toaster/>
  </div>
}
