import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Card, PageTitle, btnCls, btnDanger, errText, inputCls, notify } from './ui'

type Booking = { id: number; created_at: string; name: string; pickup: string; destination: string; depart_date: string | null; passengers: number | null; vehicle: string; source: string; status: 'baru' | 'dihubungi' | 'selesai' | 'batal'; admin_note: string }

const statusLabel: Record<Booking['status'], string> = { baru: 'Baru', dihubungi: 'Sudah dihubungi', selesai: 'Selesai', batal: 'Batal' }
const statusColor: Record<Booking['status'], string> = { baru: 'bg-[#fde8ec] text-[#a8102a]', dihubungi: 'bg-[#e8eefe] text-brand-blue', selesai: 'bg-[#e3f4ea] text-[#0f6b3a]', batal: 'bg-[#eceef3] text-muted' }

function sourceText(s: string) {
  if (s.startsWith('destinasi:')) return `Kartu destinasi: ${s.slice(10)}`
  if (s.startsWith('artikel:')) return `Artikel: ${s.slice(8)}`
  if (s.startsWith('armada:')) return `Pilihan armada: ${s.slice(7)}`
  return 'Formulir website'
}

export default function Bookings({ onChange }: { onChange: (n: number) => void }) {
  const [rows, setRows] = useState<Booking[]>([])
  const [filter, setFilter] = useState<'semua' | Booking['status']>('semua')
  const [loading, setLoading] = useState(true)

  async function load() {
    const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false }).limit(300)
    if (error) notify(errText(error), 'err')
    else {
      const list = (data ?? []) as Booking[]
      setRows(list)
      onChange(list.filter(r => r.status === 'baru').length)
    }
    setLoading(false)
  }
  useEffect(() => {
    void load()
    const t = setInterval(load, 60000)
    return () => clearInterval(t)
  }, [])

  async function patch(id: number, values: Partial<Booking>) {
    const { error } = await supabase.from('bookings').update(values).eq('id', id)
    if (error) return notify(errText(error), 'err')
    const next = rows.map(r => (r.id === id ? { ...r, ...values } : r))
    setRows(next)
    onChange(next.filter(r => r.status === 'baru').length)
  }
  async function remove(id: number) {
    if (!confirm('Hapus permintaan ini selamanya?')) return
    const { error } = await supabase.from('bookings').delete().eq('id', id)
    if (error) return notify(errText(error), 'err')
    const next = rows.filter(r => r.id !== id)
    setRows(next)
    onChange(next.filter(r => r.status === 'baru').length)
  }

  const shown = rows.filter(r => filter === 'semua' || r.status === filter)
  return <>
    <PageTitle title="Pesanan Masuk"><button className={btnCls} onClick={load}>Muat ulang</button></PageTitle>
    <p className="mb-3 text-sm text-muted">Permintaan penawaran dari formulir website. Pelanggan juga mengirim pesan ke WhatsApp Malika, jadi cocokkan dengan chat yang masuk.</p>
    <div className="mb-4 flex flex-wrap gap-2">
      {(['semua', 'baru', 'dihubungi', 'selesai', 'batal'] as const).map(f => <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`min-h-10 rounded-lg border px-3 text-sm font-bold ${filter === f ? 'border-brand-blue bg-brand-blue text-white' : 'border-line bg-white hover:bg-cream'}`}>{f === 'semua' ? 'Semua' : statusLabel[f]}{f !== 'semua' && ` (${rows.filter(r => r.status === f).length})`}</button>)}
    </div>
    {loading ? <p className="text-muted">Memuat…</p> : shown.length === 0 ? <Card><p className="text-muted">Belum ada permintaan.</p></Card> : <div className="space-y-3">
      {shown.map(r => <Card key={r.id}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-display text-lg font-extrabold">{r.pickup} → {r.destination}</p>
            <p className="text-sm text-muted">{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(r.created_at))} · {sourceText(r.source)}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${statusColor[r.status]}`}>{statusLabel[r.status]}</span>
        </div>
        <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <div><dt className="inline font-bold">Nama: </dt><dd className="inline">{r.name || '—'}</dd></div>
          <div><dt className="inline font-bold">Berangkat: </dt><dd className="inline">{r.depart_date ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(`${r.depart_date}T12:00:00`)) : '—'}</dd></div>
          <div><dt className="inline font-bold">Rombongan: </dt><dd className="inline">{r.passengers ?? '—'} orang</dd></div>
          <div><dt className="inline font-bold">Armada: </dt><dd className="inline">{r.vehicle || 'Minta rekomendasi'}</dd></div>
        </dl>
        <div className="mt-3 grid gap-2 sm:grid-cols-[220px_1fr_auto]">
          <select aria-label="Status" className={inputCls} value={r.status} onChange={e => patch(r.id, { status: e.target.value as Booking['status'] })}>{(Object.keys(statusLabel) as Booking['status'][]).map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}</select>
          <input aria-label="Catatan admin" className={inputCls} placeholder="Catatan (mis. sudah telepon, harga disepakati)" defaultValue={r.admin_note} maxLength={1000} onBlur={e => { if (e.target.value !== r.admin_note) void patch(r.id, { admin_note: e.target.value }) }}/>
          <button className={btnDanger} onClick={() => remove(r.id)}>Hapus</button>
        </div>
      </Card>)}
    </div>}
  </>
}
