import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { FleetClass, Photo, Unit } from '../lib/site'
import { Card, Check, Label, PageTitle, btnCls, btnDanger, btnPrimary, errText, inputCls, notify, removeImage, reorder, useTable } from './ui'
import PhotoManager from './PhotoManager'

function ClassRow({ c, i, count, rows, reload }: { c: FleetClass; i: number; count: number; rows: FleetClass[]; reload: () => Promise<void> }) {
  const [d, setD] = useState(c)
  useEffect(() => setD(c), [c])
  const dirty = JSON.stringify(d) !== JSON.stringify(c)
  async function save() {
    const { error } = await supabase.from('fleet_classes').update({ name: d.name.trim(), seats_label: d.seats_label.trim(), note: d.note.trim(), is_active: d.is_active }).eq('id', c.id)
    if (error) return notify(errText(error), 'err')
    notify('Golongan disimpan.')
    await reload()
  }
  async function remove() {
    if (!confirm(`Hapus golongan "${c.name}"? Harga golongan ini ikut terhapus. Unit tidak dihapus.`)) return
    const { error } = await supabase.from('fleet_classes').delete().eq('id', c.id)
    if (error) return notify(errText(error), 'err')
    await reload()
  }
  async function move(dir: number) {
    try { await reorder('fleet_classes', rows, i, i + dir); await reload() } catch (e) { notify(errText(e), 'err') }
  }
  return <div className="rounded-xl border border-line p-3">
    <div className="grid gap-3 sm:grid-cols-2">
      <Label text="Nama golongan"><input className={inputCls} value={d.name} maxLength={80} onChange={e => setD({ ...d, name: e.target.value })}/></Label>
      <Label text="Jumlah kursi" hint="(mis. 48/59 kursi)"><input className={inputCls} value={d.seats_label} maxLength={80} onChange={e => setD({ ...d, seats_label: e.target.value })}/></Label>
    </div>
    <Label text="Keterangan" className="mt-3"><textarea className={inputCls} rows={2} value={d.note} maxLength={600} onChange={e => setD({ ...d, note: e.target.value })}/></Label>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Check checked={d.is_active} onChange={v => setD({ ...d, is_active: v })} label="Tampil di website"/>
      <span className="grow"/>
      <button className={btnCls} disabled={i === 0} onClick={() => move(-1)} aria-label="Naikkan">↑</button>
      <button className={btnCls} disabled={i === count - 1} onClick={() => move(1)} aria-label="Turunkan">↓</button>
      <button className={btnDanger} onClick={remove}>Hapus</button>
      <button className={btnPrimary} disabled={!dirty || !d.name.trim()} onClick={save}>Simpan</button>
    </div>
  </div>
}

function ClassesSection({ classes, reload }: { classes: FleetClass[]; reload: () => Promise<void> }) {
  async function add() {
    const sort = classes.reduce((m, c) => Math.max(m, c.sort), 0) + 10
    const { error } = await supabase.from('fleet_classes').insert({ name: 'Golongan baru', seats_label: '', note: '', sort })
    if (error) return notify(errText(error), 'err')
    await reload()
  }
  return <>
    <PageTitle title="Golongan Armada"><button className={btnPrimary} onClick={add}>＋ Tambah golongan</button></PageTitle>
    <Card><p className="mb-3 text-sm text-muted">Golongan adalah kelompok kendaraan seperti Big Bus, Medium Bus, atau Hiace. Harga diatur per golongan di menu <b>Harga</b>.</p>
      <div className="space-y-3">{classes.map((c, i) => <ClassRow key={c.id} c={c} i={i} count={classes.length} rows={classes} reload={reload}/>)}</div>
    </Card>
  </>
}

function UnitEditor({ unit, classes, onBack, onSaved }: { unit: Unit | null; classes: FleetClass[]; onBack: () => void; onSaved: (id: number) => void }) {
  const [d, setD] = useState({ name: unit?.name ?? '', class_id: (unit ? unit.class_id : (classes[0]?.id ?? null)) as number | null, description: unit?.description ?? '', specs: unit?.specs ?? '', is_featured: unit?.is_featured ?? false, is_active: unit?.is_active ?? true })
  const [busy, setBusy] = useState(false)
  async function save() {
    if (!d.name.trim()) return notify('Nama unit wajib diisi.', 'err')
    setBusy(true)
    const values = { ...d, name: d.name.trim() }
    if (unit) {
      const { error } = await supabase.from('units').update(values).eq('id', unit.id)
      setBusy(false)
      if (error) return notify(errText(error), 'err')
      notify('Unit disimpan.')
      onSaved(unit.id)
    } else {
      const { data: last } = await supabase.from('units').select('sort').order('sort', { ascending: false }).limit(1)
      const sort = ((last?.[0] as { sort: number } | undefined)?.sort ?? 0) + 10
      const { data, error } = await supabase.from('units').insert({ ...values, sort }).select('id').single()
      setBusy(false)
      if (error) return notify(errText(error), 'err')
      notify('Unit dibuat. Sekarang tambahkan foto.')
      onSaved((data as { id: number }).id)
    }
  }
  return <>
    <PageTitle title={unit ? 'Ubah Unit' : 'Unit Baru'}><button className={btnCls} onClick={onBack}>← Kembali ke daftar</button></PageTitle>
    <Card>
      <div className="grid gap-3 sm:grid-cols-2">
        <Label text="Nama unit" hint="(mis. Jetbus 5 · Ali Bin Abi Thalib)"><input className={inputCls} value={d.name} maxLength={120} onChange={e => setD({ ...d, name: e.target.value })}/></Label>
        <Label text="Golongan"><select className={inputCls} value={d.class_id ?? ''} onChange={e => setD({ ...d, class_id: e.target.value ? Number(e.target.value) : null })}><option value="">Tanpa golongan</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name} · {c.seats_label}</option>)}</select></Label>
      </div>
      <Label text="Deskripsi singkat" className="mt-3"><textarea className={inputCls} rows={3} value={d.description} maxLength={1500} onChange={e => setD({ ...d, description: e.target.value })}/></Label>
      <Label text="Spesifikasi" hint="(satu baris per poin, mis. Mesin: Hino RK8; AC; Reclining seat)" className="mt-3"><textarea className={inputCls} rows={6} value={d.specs} maxLength={3000} onChange={e => setD({ ...d, specs: e.target.value })}/></Label>
      <div className="mt-3 flex flex-wrap gap-x-6">
        <Check checked={d.is_featured} onChange={v => setD({ ...d, is_featured: v })} label="Unit unggulan (ditampilkan besar di atas)"/>
        <Check checked={d.is_active} onChange={v => setD({ ...d, is_active: v })} label="Tampil di website"/>
      </div>
      <div className="mt-4"><button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Menyimpan…' : unit ? 'Simpan perubahan' : 'Buat unit'}</button></div>
      {unit ? <>
        <PhotoManager unitId={unit.id} kind="unit" title="Foto unit" hint="Foto pertama jadi foto utama." showGalleryToggle/>
        <PhotoManager unitId={unit.id} kind="spec" title="Foto spesifikasi" hint="Mis. foto interior, kursi, dashboard, atau daftar spesifikasi." showGalleryToggle={false}/>
      </> : <p className="mt-4 rounded-lg bg-cream p-3 text-sm text-muted">Simpan unit dulu, lalu foto bisa ditambahkan.</p>}
    </Card>
  </>
}

function UnitsSection({ classes }: { classes: FleetClass[] }) {
  const units = useTable<Unit>('units')
  const photos = useTable<Photo>('photos')
  const [editing, setEditing] = useState<number | 'new' | null>(null)

  async function remove(u: Unit) {
    if (!confirm(`Hapus unit "${u.name}" beserta semua fotonya?`)) return
    const { data } = await supabase.from('photos').select('storage_path').eq('unit_id', u.id)
    const { error } = await supabase.from('units').delete().eq('id', u.id)
    if (error) return notify(errText(error), 'err')
    for (const p of (data ?? []) as { storage_path: string | null }[]) await removeImage(p.storage_path)
    await units.reload()
    await photos.reload()
  }
  async function move(i: number, dir: number) {
    try { await reorder('units', units.rows, i, i + dir); await units.reload() } catch (e) { notify(errText(e), 'err') }
  }

  if (editing !== null) {
    const u = editing === 'new' ? null : units.rows.find(x => x.id === editing) ?? null
    return <UnitEditor key={String(editing)} unit={u} classes={classes} onBack={() => { setEditing(null); void units.reload(); void photos.reload() }} onSaved={async id => { await units.reload(); setEditing(id) }}/>
  }
  return <>
    <PageTitle title="Unit Armada"><button className={btnPrimary} onClick={() => setEditing('new')}>＋ Tambah unit</button></PageTitle>
    {units.loading ? <p className="text-muted">Memuat…</p> : units.rows.length === 0 ? <Card><p className="text-muted">Belum ada unit.</p></Card> : <div className="space-y-3">
      {units.rows.map((u, i) => {
        const cover = photos.rows.filter(p => p.unit_id === u.id && p.kind === 'unit').sort((a, b) => a.sort - b.sort)[0]
        const c = classes.find(x => x.id === u.class_id)
        return <Card key={u.id} className="flex flex-wrap items-center gap-3">
          {cover ? <img src={cover.url} alt="" className="h-16 w-24 rounded-lg object-cover"/> : <div className="grid h-16 w-24 place-items-center rounded-lg bg-cream text-xs text-muted">Tanpa foto</div>}
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-extrabold leading-tight">{u.name}</p>
            <p className="text-sm text-muted">{c ? `${c.name} · ${c.seats_label}` : 'Tanpa golongan'}{u.is_featured && ' · Unggulan'}{!u.is_active && ' · Disembunyikan'}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button className={btnCls} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Naikkan">↑</button>
            <button className={btnCls} disabled={i === units.rows.length - 1} onClick={() => move(i, 1)} aria-label="Turunkan">↓</button>
            <button className={btnPrimary} onClick={() => setEditing(u.id)}>Ubah</button>
            <button className={btnDanger} onClick={() => remove(u)}>Hapus</button>
          </div>
        </Card>
      })}
    </div>}
  </>
}

export default function Fleet() {
  const classes = useTable<FleetClass>('fleet_classes')
  const [mode, setMode] = useState<'unit' | 'golongan'>('unit')
  return <>
    <div className="mb-5 inline-flex rounded-xl border border-line bg-white p-1">
      {(['unit', 'golongan'] as const).map(m => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)} className={`min-h-10 rounded-lg px-4 text-sm font-bold ${mode === m ? 'bg-brand-blue text-white' : 'text-muted hover:text-ink'}`}>{m === 'unit' ? 'Unit & Foto' : 'Golongan'}</button>)}
    </div>
    {mode === 'unit' ? <UnitsSection classes={classes.rows}/> : <ClassesSection classes={classes.rows} reload={classes.reload}/>}
  </>
}
