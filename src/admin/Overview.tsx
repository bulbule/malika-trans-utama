import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Card, PageTitle, errText, notify } from './ui'

type Pair = { visitors: number; views: number }
type Stats = {
  daily: { d: string; visitors: number; views: number }[]
  today: Pair; week: Pair; month: Pair
  pages: { path: string; views: number; visitors: number }[]
  sources: { source: string; visitors: number }[]
  devices: { device: string; visitors: number }[]
  bookings: { today: number; week: number; month: number }
}

const fmt = (n: number) => n.toLocaleString('id-ID')
const dayLabel = (d: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(`${d}T12:00:00`))

function Stat({ label, value, sub }: { label: string; value: number; sub: string }) {
  return <Card className="!p-4"><p className="text-sm font-bold text-muted">{label}</p><p className="mt-1 font-display text-3xl font-extrabold leading-none tracking-tight text-brand-blue">{fmt(value)}</p><p className="mt-1.5 text-sm text-muted">{sub}</p></Card>
}

function Bars({ rows }: { rows: { label: string; value: number; note?: string }[] }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  if (!rows.length) return <p className="text-sm text-muted">Belum ada data.</p>
  return <ul className="space-y-2.5">{rows.map(r => <li key={r.label}>
    <div className="flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate font-bold">{r.label}</span><span className="shrink-0 text-muted">{fmt(r.value)}{r.note ? ` ${r.note}` : ''}</span></div>
    <div className="mt-1 h-2 rounded-full bg-cream"><div className="h-2 rounded-full bg-brand-blue" style={{ width: `${Math.max(4, (r.value / max) * 100)}%` }}/></div>
  </li>)}</ul>
}

function Chart({ daily }: { daily: Stats['daily'] }) {
  const max = Math.max(1, ...daily.map(d => d.visitors))
  const W = 600, H = 170, pad = 22, bw = (W - pad) / Math.max(daily.length, 1)
  const every = daily.length > 20 ? 5 : daily.length > 10 ? 2 : 1
  return <svg viewBox={`0 0 ${W} ${H + 26}`} className="w-full" role="img" aria-label="Grafik pengunjung per hari">
    {[0, .5, 1].map(f => <g key={f}><line x1={pad} x2={W} y1={H - f * (H - 14)} y2={H - f * (H - 14)} stroke="#e1e6f5"/><text x="0" y={H - f * (H - 14) + 4} fontSize="11" fill="#6b7692">{Math.round(max * f)}</text></g>)}
    {daily.map((d, i) => {
      const h = (d.visitors / max) * (H - 14)
      const x = pad + i * bw
      return <g key={d.d}>
        <rect x={x + bw * .15} y={H - h} width={bw * .7} height={Math.max(h, d.visitors ? 2 : 0)} rx="3" fill="#192ba1"><title>{`${dayLabel(d.d)}: ${d.visitors} pengunjung, ${d.views} halaman dibuka`}</title></rect>
        {i % every === 0 && <text x={x + bw / 2} y={H + 16} fontSize="10.5" textAnchor="middle" fill="#6b7692">{dayLabel(d.d)}</text>}
      </g>
    })}
  </svg>
}

export default function Overview() {
  const [days, setDays] = useState(14)
  const [s, setS] = useState<Stats | null>(null)
  const [names, setNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    supabase.rpc('admin_stats', { days }).then(({ data, error }) => {
      if (error) notify(errText(error), 'err'); else setS(data as Stats)
      setLoading(false)
    })
  }, [days])
  useEffect(() => {
    supabase.from('fleet_classes').select('id,name').then(({ data }) => {
      const m: Record<string, string> = {}
      for (const c of (data ?? []) as { id: number; name: string }[]) m[`/armada/${c.id}`] = `Golongan ${c.name}`
      setNames(m)
    })
  }, [])

  const pageName = (p: string) => p === '/' ? 'Beranda' : names[p] ?? (p.startsWith('/inspirasi/') ? `Artikel: ${decodeURIComponent(p.slice(11))}` : p === '/inspirasi' ? 'Daftar artikel' : p)
  const empty = s && s.month.views === 0

  return <>
    <PageTitle title="Ringkasan"><div className="inline-flex rounded-xl border border-line bg-white p-1">{[7, 14, 30].map(n => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)} className={`min-h-9 rounded-lg px-3 text-sm font-bold ${days === n ? 'bg-brand-blue text-white' : 'text-muted hover:text-ink'}`}>{n} hari</button>)}</div></PageTitle>
    {loading && !s ? <p className="text-muted">Memuat…</p> : s && <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Pengunjung hari ini" value={s.today.visitors} sub={`${fmt(s.today.views)} halaman dibuka`}/>
        <Stat label="7 hari terakhir" value={s.week.visitors} sub={`${fmt(s.week.views)} halaman dibuka`}/>
        <Stat label="30 hari terakhir" value={s.month.visitors} sub={`${fmt(s.month.views)} halaman dibuka`}/>
        <Stat label="Permintaan pesanan" value={s.bookings.week} sub={`7 hari · ${fmt(s.bookings.today)} hari ini · ${fmt(s.bookings.month)} per 30 hari`}/>
      </div>
      {empty && <Card className="!bg-[#fff8e6]"><p className="text-sm"><b>Statistik baru mulai dihitung hari ini</b>, jadi angkanya masih kecil. Kunjungan dari admin tidak ikut dihitung.</p></Card>}
      <Card><h3 className="font-display text-lg font-extrabold">Pengunjung per hari</h3><p className="mb-2 text-sm text-muted">Orang unik yang membuka website setiap hari (zona waktu WIB).</p><Chart daily={s.daily}/></Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><h3 className="mb-3 font-display text-lg font-extrabold">Halaman terpopuler</h3><Bars rows={s.pages.map(p => ({ label: pageName(p.path), value: p.views, note: 'dibuka' }))}/></Card>
        <Card><h3 className="mb-3 font-display text-lg font-extrabold">Asal pengunjung</h3><Bars rows={s.sources.map(p => ({ label: p.source, value: p.visitors, note: 'orang' }))}/><p className="mt-3 text-sm text-muted">"Langsung / WhatsApp" berarti link dibuka dari aplikasi tanpa asal yang terbaca, termasuk link yang dibagikan lewat WhatsApp.</p></Card>
        <Card><h3 className="mb-3 font-display text-lg font-extrabold">Perangkat</h3><Bars rows={s.devices.map(p => ({ label: p.device, value: p.visitors, note: 'orang' }))}/></Card>
        <Card><h3 className="mb-2 font-display text-lg font-extrabold">Catatan</h3><ul className="list-disc space-y-1.5 pl-5 text-sm text-muted"><li>Pengunjung dihitung per perangkat. Satu orang yang membuka dari HP dan laptop dihitung dua.</li><li>Tidak memakai cookie dan tidak menyimpan alamat IP.</li><li>Kunjungan dari perangkat yang pernah login admin tidak dihitung.</li></ul></Card>
      </div>
    </div>}
  </>
}
