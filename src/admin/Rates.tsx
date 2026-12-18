import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { FleetClass, Rate, RateRoute } from '../lib/site'
import { Card, Check, Label, PageTitle, btnCls, btnDanger, btnPrimary, errText, inputCls, notify, onlyDigits, reorder, rupiahInput, useTable } from './ui'

function SettingsBox() {
  const [v, setV] = useState({ rates_label: '', rates_intro: '', rates_terms: '' })
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    supabase.from('site_settings').select('*').then(({ data }) => {
      const m: Record<string, string> = {}
      for (const r of (data ?? []) as { key: string; value: string }[]) m[r.key] = r.value
      setV({ rates_label: m.rates_label ?? '', rates_intro: m.rates_intro ?? '', rates_terms: m.rates_terms ?? '' })
      setLoaded(true)
    })
  }, [])
  async function save() {
    const { error } = await supabase.from('site_settings').upsert(Object.entries(v).map(([key, value]) => ({ key, value })))
    if (error) return notify(errText(error), 'err')
    notify('Teks harga disimpan.')
  }
  if (!loaded) return null
  return <Card className="mb-5">
    <h3 className="font-display text-lg font-extrabold">Teks di halaman harga</h3>
    <div className="mt-3 space-y-3">
      <Label text="Judul kolom harga" hint="(mis. Tarif 2025)"><input className={inputCls} maxLength={60} value={v.rates_label} onChange={e => setV({ ...v, rates_label: e.target.value })}/></Label>
      <Label text="Keterangan di atas tabel harga"><textarea className={inputCls} rows={2} value={v.rates_intro} onChange={e => setV({ ...v, rates_intro: e.target.value })}/></Label>
      <Label text="Ketentuan sewa" hint="(satu baris = satu poin)"><textarea className={inputCls} rows={5} value={v.rates_terms} onChange={e => setV({ ...v, rates_terms: e.target.value })}/></Label>
      <button className={btnPrimary} onClick={save}>Simpan teks</button>
    </div>
  </Card>
}

function RouteCard({ r, i, rows, classes, rates, reload }: { r: RateRoute; i: number; rows: RateRoute[]; classes: FleetClass[]; rates: Rate[]; reload: () => Promise<void> }) {
  const initPrices = () => Object.fromEntries(classes.map(c => [c.id, String(rates.find(x => x.route_id === r.id && x.class_id === c.id)?.price ?? '')])) as Record<number, string>
  const [d, setD] = useState({ group_title: r.group_title, route: r.route, duration: r.duration, is_active: r.is_active })
  const [prices, setPrices] = useState<Record<number, string>>(initPrices)
  const key = JSON.stringify([r, classes.map(c => [c.id, rates.find(x => x.route_id === r.id && x.class_id === c.id)?.price])])
  useEffect(() => {
    setD({ group_title: r.group_title, route: r.route, duration: r.duration, is_active: r.is_active })
    setPrices(initPrices())
  }, [key])
  const dirty = key !== JSON.stringify([{ ...r, ...d }, classes.map(c => [c.id, prices[c.id] ? Number(prices[c.id]) : undefined])])

  async function save() {
    const { error } = await supabase.from('rate_routes').update({ group_title: d.group_title.trim(), route: d.route.trim(), duration: d.duration.trim(), is_active: d.is_active }).eq('id', r.id)
    if (error) return notify(errText(error), 'err')
    const upserts = classes.filter(c => prices[c.id]).map(c => ({ route_id: r.id, class_id: c.id, price: Number(prices[c.id]) }))
    const deletes = classes.filter(c => !prices[c.id] && rates.some(x => x.route_id === r.id && x.class_id === c.id)).map(c => c.id)
    if (upserts.length) {
      const res = await supabase.from('rates').upsert(upserts, { onConflict: 'route_id,class_id' })
      if (res.error) return notify(errText(res.error), 'err')
    }
    if (deletes.length) {
      const res = await supabase.from('rates').delete().eq('route_id', r.id).in('class_id', deletes)
      if (res.error) return notify(errText(res.error), 'err')
    }
    notify('Harga disimpan.')
    await reload()
  }
  async function remove() {
    if (!confirm('Hapus rute ini beserta semua harganya?')) return
    const { error } = await supabase.from('rate_routes').delete().eq('id', r.id)
    if (error) return notify(errText(error), 'err')
    await reload()
  }
  async function move(dir: number) {
    try { await reorder('rate_routes', rows, i, i + dir); await reload() } catch (e) { notify(errText(e), 'err') }
  }
  return <Card>
    <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
      <Label text="Rute / tujuan"><textarea className={inputCls} rows={2} maxLength={400} value={d.route} onChange={e => setD({ ...d, route: e.target.value })}/></Label>
      <div className="space-y-3">
        <Label text="Durasi"><input className={inputCls} maxLength={60} placeholder="mis. 1 hari" value={d.duration} onChange={e => setD({ ...d, duration: e.target.value })}/></Label>
      </div>
    </div>
    <Label text="Kelompok" hint="(muncul sebagai pilihan 'Durasi Sewa')" className="mt-3"><input list="rate-groups" className={inputCls} maxLength={80} value={d.group_title} onChange={e => setD({ ...d, group_title: e.target.value })}/></Label>
    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {classes.map(c => <Label key={c.id} text={c.name} hint={`(${c.seats_label})`}>
        <span className="flex items-center gap-1.5"><span className="text-sm font-bold text-muted">Rp</span><input className={inputCls} inputMode="numeric" placeholder="kosong = tidak ditawarkan" value={rupiahInput(prices[c.id] ?? '')} onChange={e => setPrices({ ...prices, [c.id]: onlyDigits(e.target.value) })}/></span>
      </Label>)}
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Check checked={d.is_active} onChange={v => setD({ ...d, is_active: v })} label="Tampil di website"/>
      <span className="grow"/>
      <button className={btnCls} disabled={i === 0} onClick={() => move(-1)} aria-label="Naikkan">↑</button>
      <button className={btnCls} disabled={i === rows.length - 1} onClick={() => move(1)} aria-label="Turunkan">↓</button>
      <button className={btnDanger} onClick={remove}>Hapus</button>
      <button className={btnPrimary} disabled={!dirty || !d.route.trim() || !d.group_title.trim()} onClick={save}>Simpan</button>
    </div>
  </Card>
}

export default function Rates() {
  const classes = useTable<FleetClass>('fleet_classes')
  const routes = useTable<RateRoute>('rate_routes')
  const rates = useTable<Rate>('rates', 'route_id')
  const activeClasses = classes.rows.filter(c => c.is_active)
  const groups = [...new Set(['Hingga 1 hari', 'Lebih dari 1 hari', ...routes.rows.map(r => r.group_title)])]
  const reloadAll = async () => { await Promise.all([routes.reload(), rates.reload()]) }

  async function add() {
    const sort = routes.rows.reduce((m, r) => Math.max(m, r.sort), 0) + 10
    const group = routes.rows[routes.rows.length - 1]?.group_title ?? 'Hingga 1 hari'
    const { error } = await supabase.from('rate_routes').insert({ group_title: group, route: 'Rute baru', duration: '1 hari', sort })
    if (error) return notify(errText(error), 'err')
    await reloadAll()
  }

  return <>
    <PageTitle title="Harga Sewa"><button className={btnPrimary} onClick={add}>＋ Tambah rute</button></PageTitle>
    <SettingsBox/>
    <datalist id="rate-groups">{groups.map(g => <option key={g} value={g}/>)}</datalist>
    <p className="mb-3 text-sm text-muted">Isi harga dalam rupiah penuh (mis. 2.800.000). Kosongkan kolom jika golongan itu tidak ditawarkan untuk rute tersebut. Golongan diatur di menu Armada.</p>
    {routes.loading || rates.loading || classes.loading ? <p className="text-muted">Memuat…</p> : <div className="space-y-3">
      {routes.rows.map((r, i) => <RouteCard key={r.id} r={r} i={i} rows={routes.rows} classes={activeClasses} rates={rates.rows} reload={reloadAll}/>)}
    </div>}
  </>
}
