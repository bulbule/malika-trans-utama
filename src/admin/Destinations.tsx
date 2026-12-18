import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Destination } from '../lib/site'
import { Card, Check, Label, PageTitle, PhotoUploader, btnCls, btnDanger, btnPrimary, errText, inputCls, notify, removeImage, reorder, useTable } from './ui'

function DestRow({ d0, i, rows, reload }: { d0: Destination; i: number; rows: Destination[]; reload: () => Promise<void> }) {
  const [d, setD] = useState(d0)
  useEffect(() => setD(d0), [d0])
  const dirty = JSON.stringify({ ...d, image_url: 0, storage_path: 0 }) !== JSON.stringify({ ...d0, image_url: 0, storage_path: 0 })

  async function save() {
    const { error } = await supabase.from('destinations').update({ name: d.name.trim(), region_label: d.region_label.trim(), detail: d.detail.trim(), show_card: d.show_card, is_active: d.is_active }).eq('id', d0.id)
    if (error) return notify(errText(error), 'err')
    notify('Destinasi disimpan.')
    await reload()
  }
  async function setImage(r: { url: string; path: string } | null) {
    const old = d0.storage_path
    const { error } = await supabase.from('destinations').update({ image_url: r?.url ?? null, storage_path: r?.path ?? null }).eq('id', d0.id)
    if (error) { if (r) await removeImage(r.path); throw error }
    await removeImage(old)
    await reload()
  }
  async function remove() {
    if (!confirm(`Hapus destinasi "${d0.name}"?`)) return
    const { error } = await supabase.from('destinations').delete().eq('id', d0.id)
    if (error) return notify(errText(error), 'err')
    await removeImage(d0.storage_path)
    await reload()
  }
  async function move(dir: number) {
    try { await reorder('destinations', rows, i, i + dir); await reload() } catch (e) { notify(errText(e), 'err') }
  }
  return <Card>
    <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
      <div>
        {d0.image_url ? <img src={d0.image_url} alt="" className="aspect-[1.4] w-full rounded-xl object-cover"/> : <div className="grid aspect-[1.4] w-full place-items-center rounded-xl bg-cream text-sm text-muted">Tanpa foto</div>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <PhotoUploader folder="destinasi" label={d0.image_url ? 'Ganti foto' : 'Unggah foto'} onUploaded={r => setImage(r)}/>
          {d0.image_url && <button className={btnDanger} onClick={() => setImage(null).catch(e => notify(errText(e), 'err'))}>Hapus foto</button>}
        </div>
      </div>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Label text="Nama destinasi"><input className={inputCls} maxLength={80} value={d.name} onChange={e => setD({ ...d, name: e.target.value })}/></Label>
          <Label text="Wilayah" hint="(mis. JAWA TENGAH)"><input className={inputCls} maxLength={80} value={d.region_label} onChange={e => setD({ ...d, region_label: e.target.value })}/></Label>
        </div>
        <Label text="Keterangan singkat"><input className={inputCls} maxLength={200} value={d.detail} onChange={e => setD({ ...d, detail: e.target.value })}/></Label>
        <div className="flex flex-wrap gap-x-6">
          <Check checked={d.show_card} onChange={v => setD({ ...d, show_card: v })} label="Tampil sebagai kartu foto"/>
          <Check checked={d.is_active} onChange={v => setD({ ...d, is_active: v })} label="Tampil di website"/>
        </div>
        <p className="text-sm text-muted">Tanpa kartu foto, destinasi tampil sebagai tombol di “Lihat destinasi lainnya”.</p>
        <div className="flex flex-wrap gap-2">
          <button className={btnCls} disabled={i === 0} onClick={() => move(-1)} aria-label="Naikkan">↑</button>
          <button className={btnCls} disabled={i === rows.length - 1} onClick={() => move(1)} aria-label="Turunkan">↓</button>
          <button className={btnDanger} onClick={remove}>Hapus</button>
          <button className={btnPrimary} disabled={!dirty || !d.name.trim()} onClick={save}>Simpan</button>
        </div>
      </div>
    </div>
  </Card>
}

export default function Destinations() {
  const t = useTable<Destination>('destinations')
  async function add() {
    const sort = t.rows.reduce((m, r) => Math.max(m, r.sort), 0) + 10
    const { error } = await supabase.from('destinations').insert({ name: 'Destinasi baru', sort })
    if (error) return notify(errText(error), 'err')
    await t.reload()
  }
  return <>
    <PageTitle title="Destinasi Favorit"><button className={btnPrimary} onClick={add}>＋ Tambah destinasi</button></PageTitle>
    <p className="mb-3 text-sm text-muted">Pengunjung yang menekan destinasi langsung diarahkan ke formulir pemesanan dengan tujuan terisi.</p>
    {t.loading ? <p className="text-muted">Memuat…</p> : <div className="space-y-3">{t.rows.map((d, i) => <DestRow key={d.id} d0={d} i={i} rows={t.rows} reload={t.reload}/>)}</div>}
  </>
}
