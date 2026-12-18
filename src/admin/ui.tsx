import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { removeImage, uploadImage } from '../lib/images'

type ToastItem = { id: number; text: string; kind: 'ok' | 'err' }
const listeners = new Set<(t: ToastItem) => void>()
let toastId = 0
export function notify(text: string, kind: 'ok' | 'err' = 'ok') {
  const t = { id: ++toastId, text, kind }
  listeners.forEach(l => l(t))
}
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([])
  useEffect(() => {
    const l = (t: ToastItem) => {
      setItems(x => [...x, t])
      setTimeout(() => setItems(x => x.filter(i => i.id !== t.id)), 4000)
    }
    listeners.add(l)
    return () => { listeners.delete(l) }
  }, [])
  return <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
    {items.map(t => <div key={t.id} className={`pointer-events-auto max-w-md rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg ${t.kind === 'ok' ? 'bg-[#0f6b3a]' : 'bg-[#a8102a]'}`}>{t.text}</div>)}
  </div>
}

export function errText(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return 'Terjadi kesalahan'
}

export const inputCls = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-ink'
export const btnCls = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-bold text-ink hover:bg-cream disabled:opacity-50'
export const btnPrimary = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-brand-blue px-4 text-sm font-extrabold text-white hover:bg-[#13217f] disabled:opacity-50'
export const btnDanger = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#e3a2ae] bg-white px-3 text-sm font-bold text-[#a8102a] hover:bg-[#fdf0f2] disabled:opacity-50'

export function Label({ text, hint, children, className = '' }: { text: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={`block text-sm font-bold ${className}`}>{text}{hint && <span className="ml-1 font-normal text-muted">{hint}</span>}<span className="mt-1 block font-normal">{children}</span></label>
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white p-4 sm:p-5 ${className}`}>{children}</div>
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl font-extrabold tracking-tight">{title}</h2><div className="flex flex-wrap gap-2">{children}</div></div>
}

export function Check({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-bold"><input type="checkbox" className="size-4 accent-[#192ba1]" checked={checked} onChange={e => onChange(e.target.checked)}/>{label}</label>
}

// Unggah satu/banyak foto; foto otomatis diperkecil.
export function PhotoUploader({ folder, multiple = false, label, onUploaded, disabled }: { folder: string; multiple?: boolean; label: string; onUploaded: (r: { url: string; path: string }) => Promise<void> | void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  async function onFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    try {
      for (const f of Array.from(files)) {
        const r = await uploadImage(f, folder)
        await onUploaded(r)
      }
    } catch (e) {
      notify(errText(e), 'err')
    } finally {
      setBusy(false)
      if (ref.current) ref.current.value = ''
    }
  }
  return <>
    <input ref={ref} type="file" accept="image/*" multiple={multiple} className="hidden" onChange={e => onFiles(e.target.files)}/>
    <button type="button" className={btnCls} disabled={busy || disabled} onClick={() => ref.current?.click()}>{busy ? 'Mengunggah…' : `＋ ${label}`}</button>
  </>
}

// Tukar urutan: tulis ulang kolom "sort" agar rapi.
export async function reorder(table: string, rows: { id: number; sort: number }[], from: number, to: number) {
  if (to < 0 || to >= rows.length) return
  const next = rows.slice()
  const [m] = next.splice(from, 1)
  next.splice(to, 0, m)
  const results = await Promise.all(next.map((r, i) => supabase.from(table).update({ sort: (i + 1) * 10 }).eq('id', r.id)))
  const bad = results.find(r => r.error)
  if (bad?.error) throw bad.error
}

export function useTable<T>(table: string, order = 'sort', ascending = true) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const reload = async () => {
    const { data, error } = await supabase.from(table).select('*').order(order, { ascending })
    if (error) notify(errText(error), 'err')
    else setRows((data ?? []) as T[])
    setLoading(false)
  }
  useEffect(() => { void reload() }, [])
  return { rows, loading, reload }
}

export const rupiahInput = (digits: string) => (digits ? Number(digits).toLocaleString('id-ID') : '')
export const onlyDigits = (s: string) => s.replace(/\D/g, '')

export { removeImage }
