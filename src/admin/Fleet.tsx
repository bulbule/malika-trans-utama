import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { FEATURES } from '../lib/site'
import type { FleetClass, Photo, Unit } from '../lib/site'
import { uploadImage } from '../lib/images'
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

function PendingPhotos({ files, onChange, label }: { files: File[]; onChange: (f: File[]) => void; label: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const urls = useMemo(() => files.map(f => URL.createObjectURL(f)), [files])
  useEffect(() => () => urls.forEach(u => URL.revokeObjectURL(u)), [urls])
  return <div>
    <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={e => { onChange([...files, ...Array.from(e.target.files ?? [])]); if (ref.current) ref.current.value = '' }}/>
    <button type="button" className={btnCls} onClick={() => ref.current?.click()}>＋ {label}</button>
    {files.length > 0 && <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
      {files.map((f, i) => <div key={i} className="overflow-hidden rounded-xl border border-line bg-cream">
        <img src={urls[i]} alt="" className="aspect-[1.5] w-full bg-white object-cover"/>
        <div className="p-2"><button type="button" className={btnDanger} onClick={() => onChange(files.filter((_, x) => x !== i))}>Buang</button></div>
      </div>)}
    </div>}
  </div>
}

function FeaturePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return <div className="flex flex-wrap gap-x-5">
    {FEATURES.map(f => <Check key={f.key} checked={value.includes(f.key)} onChange={on => onChange(on ? [...value, f.key] : value.filter(k => k !== f.key))} label={f.label}/>)}
  </div>
}

function UnitEditor({ unit, classes, defaultClass, onBack, onSaved }: { unit: Unit | null; classes: FleetClass[]; defaultClass: number | null; onBack: () => void; onSaved: (id: number) => void }) {
  const [d, setD] = useState({
    name: unit?.name ?? '', class_id: (unit ? unit.class_id : (defaultClass ?? classes[0]?.id ?? null)) as number | null,
    seats: unit?.seats != null ? String(unit.seats) : '', features: unit?.features ?? [] as string[],
    description: unit?.description ?? '', specs: unit?.specs ?? '', is_featured: unit?.is_featured ?? false, is_active: unit?.is_active ?? true,
  })
  const [specFiles, setSpecFiles] = useState<File[]>([])
  const [unitFiles, setUnitFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [newCls, setNewCls] = useState(classes.length === 0)
  const [cn, setCn] = useState({ name: '', seats_label: '' })
  async function save() {
    let cls = classes.find(c => c.id === d.class_id)
    if (newCls) {
      if (!cn.name.trim()) return notify('Isi nama golongan baru.', 'err')
      const sort = classes.reduce((m, c) => Math.max(m, c.sort), 0) + 10
      const { data: made, error: ce } = await supabase.from('fleet_classes').insert({ name: cn.name.trim(), seats_label: cn.seats_label.trim(), note: '', sort }).select('*').single()
      if (ce) return notify(errText(ce), 'err')
      cls = made as FleetClass
      d.class_id = cls.id
    }
    if (!cls) return notify('Pilih golongan dulu.', 'err')
    const seats = d.seats.trim() ? Number(d.seats) : null
    if (seats != null && (!Number.isInteger(seats) || seats < 1 || seats > 100)) return notify('Jumlah seat harus angka 1–100.', 'err')
    const name = d.name.trim() || `${cls.name}${seats ? ` ${seats} Kursi` : ''}`
    setBusy(true)
    const values = { name, class_id: d.class_id, seats, features: d.features, description: d.description, specs: d.specs, is_featured: d.is_featured, is_active: d.is_active }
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
      if (error) { setBusy(false); return notify(errText(error), 'err') }
      const id = (data as { id: number }).id
      let failed = 0
      const jobs = [...unitFiles.map(f => ['unit', f] as const), ...specFiles.map(f => ['spec', f] as const)]
      for (let i = 0; i < jobs.length; i++) {
        const [kind, file] = jobs[i]
        try {
          const r = await uploadImage(file, `unit-${id}`)
          const { error: pe } = await supabase.from('photos').insert({ unit_id: id, kind, url: r.url, storage_path: r.path, caption: '', in_gallery: false, sort: (i + 1) * 10 })
          if (pe) { await removeImage(r.path); throw pe }
        } catch (e) { failed += 1; notify(errText(e), 'err') }
      }
      setBusy(false)
      notify(failed ? `Unit dibuat, ${failed} foto gagal diunggah. Tambahkan lagi di halaman ubah.` : `Unit dibuat dan otomatis masuk ke golongan ${cls.name}.`, failed ? 'err' : 'ok')
      onSaved(id)
    }
  }
  return <>
    <PageTitle title={unit ? 'Ubah Unit' : 'Tambah Unit'}><button className={btnCls} onClick={onBack}>← Kembali ke daftar</button></PageTitle>
    <Card>
      <div className="space-y-5">
        <section><h3 className="font-display text-base font-extrabold">1. Golongan</h3>
          <p className="text-sm text-muted">Unit otomatis tampil di halaman golongan yang dipilih.</p>
          <select className={`${inputCls} mt-2`} aria-label="Golongan" value={newCls ? 'new' : (d.class_id ?? '')} onChange={e => { if (e.target.value === 'new') setNewCls(true); else { setNewCls(false); setD({ ...d, class_id: e.target.value ? Number(e.target.value) : null }) } }}>{classes.map(c => <option key={c.id} value={c.id}>{c.name} · {c.seats_label}</option>)}<option value="new">＋ Golongan baru…</option></select>
          {newCls && <div className="mt-3 grid gap-3 rounded-xl bg-cream p-3 sm:grid-cols-2">
            <Label text="Nama golongan baru" hint="(mis. Bus Mini)"><input className={inputCls} value={cn.name} maxLength={80} onChange={e => setCn({ ...cn, name: e.target.value })}/></Label>
            <Label text="Keterangan kursi" hint="(mis. 20 kursi)"><input className={inputCls} value={cn.seats_label} maxLength={80} onChange={e => setCn({ ...cn, seats_label: e.target.value })}/></Label>
          </div>}
        </section>
        <section><h3 className="font-display text-base font-extrabold">2. Nama & seat</h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <Label text="Nama unit" hint="(boleh dikosongkan; mis. Jetbus 5 · Ali Bin Abi Thalib)"><input className={inputCls} value={d.name} maxLength={120} onChange={e => setD({ ...d, name: e.target.value })}/></Label>
            <Label text="Jumlah seat"><input className={inputCls} inputMode="numeric" value={d.seats} placeholder="mis. 59" maxLength={3} onChange={e => setD({ ...d, seats: e.target.value.replace(/\D/g, '') })}/></Label>
          </div>
        </section>
        {unit ? null : <section><h3 className="font-display text-base font-extrabold">3. Foto unit</h3>
          <p className="mb-2 text-sm text-muted">Foto bus tampak luar. PNG transparan (tanpa latar) boleh. Foto pertama jadi sampul di halaman golongan.</p>
          <PendingPhotos files={unitFiles} onChange={setUnitFiles} label="Pilih foto unit"/>
        </section>}
        {unit ? null : <section><h3 className="font-display text-base font-extrabold">4. Foto spesifikasi</h3>
          <p className="mb-2 text-sm text-muted">Foto interior, kursi, atau spesifikasi unit. Boleh banyak. Foto diperkecil otomatis.</p>
          <PendingPhotos files={specFiles} onChange={setSpecFiles} label="Pilih foto spesifikasi"/>
        </section>}
        <section><h3 className="font-display text-base font-extrabold">{unit ? '3' : '5'}. Fitur bus</h3>
          <FeaturePicker value={d.features} onChange={features => setD({ ...d, features })}/>
        </section>
        <details className="rounded-xl border border-line px-3" open={!!unit}>
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-extrabold">Tambahan (opsional)</summary>
          <Label text="Deskripsi singkat" className="mt-1"><textarea className={inputCls} rows={3} value={d.description} maxLength={1500} onChange={e => setD({ ...d, description: e.target.value })}/></Label>
          <Label text="Spesifikasi teks" hint="(satu baris per poin, mis. Mesin: Hino RK8)" className="mt-3"><textarea className={inputCls} rows={5} value={d.specs} maxLength={3000} onChange={e => setD({ ...d, specs: e.target.value })}/></Label>
          <div className="mb-2 mt-2 flex flex-wrap gap-x-6">
            <Check checked={d.is_featured} onChange={v => setD({ ...d, is_featured: v })} label="Unit unggulan (tampil besar di beranda)"/>
            <Check checked={d.is_active} onChange={v => setD({ ...d, is_active: v })} label="Tampil di website"/>
          </div>
        </details>
      </div>
      <div className="mt-5"><button className={btnPrimary} disabled={busy} onClick={save}>{busy ? 'Menyimpan…' : unit ? 'Simpan perubahan' : 'Simpan unit'}</button></div>
      {unit && <>
        <PhotoManager unitId={unit.id} kind="unit" title="Foto unit (tampak bus)" hint="PNG transparan boleh. Foto pertama jadi sampul di halaman golongan." showGalleryToggle/>
        <PhotoManager unitId={unit.id} kind="spec" title="Foto spesifikasi" hint="Tampil di popup unit pada halaman golongan." showGalleryToggle={false}/>
      </>}
    </Card>
  </>
}

export default function Fleet() {
  const classes = useTable<FleetClass>('fleet_classes')
  const units = useTable<Unit>('units')
  const photos = useTable<Photo>('photos')
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [defaultClass, setDefaultClass] = useState<number | null>(null)
  const [openClass, setOpenClass] = useState<number | null>(null)

  async function remove(u: Unit) {
    if (!confirm(`Hapus unit "${u.name}" beserta semua fotonya?`)) return
    const { data } = await supabase.from('photos').select('storage_path').eq('unit_id', u.id)
    const { error } = await supabase.from('units').delete().eq('id', u.id)
    if (error) return notify(errText(error), 'err')
    for (const p of (data ?? []) as { storage_path: string | null }[]) await removeImage(p.storage_path)
    await units.reload()
    await photos.reload()
  }
  async function move(u: Unit, dir: number) {
    const group = units.rows.filter(x => x.class_id === u.class_id)
    const i = group.findIndex(x => x.id === u.id)
    try { await reorder('units', group, i, i + dir); await units.reload() } catch (e) { notify(errText(e), 'err') }
  }
  async function addClass() {
    const sort = classes.rows.reduce((m, c) => Math.max(m, c.sort), 0) + 10
    const { data, error } = await supabase.from('fleet_classes').insert({ name: 'Golongan baru', seats_label: '', note: '', sort }).select('id').single()
    if (error) return notify(errText(error), 'err')
    await classes.reload()
    setOpenClass((data as { id: number }).id)
  }
  async function reloadAll() { await classes.reload(); await units.reload() }

  if (editing !== null) {
    const u = editing === 'new' ? null : units.rows.find(x => x.id === editing) ?? null
    return <UnitEditor key={String(editing)} unit={u} classes={classes.rows} defaultClass={defaultClass} onBack={() => { setEditing(null); void reloadAll(); void photos.reload() }} onSaved={async id => { await reloadAll(); await photos.reload(); if (editing === 'new') setEditing(null); else setEditing(id) }}/>
  }

  const groups: { cls: FleetClass | null; list: Unit[] }[] = classes.rows.map(c => ({ cls: c, list: units.rows.filter(u => u.class_id === c.id) }))
  const loose = units.rows.filter(u => !classes.rows.some(c => c.id === u.class_id))
  if (loose.length) groups.push({ cls: null, list: loose })

  return <>
    <PageTitle title="Armada">
      <button className={btnCls} onClick={addClass}>＋ Golongan baru</button>
      <button className={btnPrimary} onClick={() => { setDefaultClass(null); setEditing('new') }}>＋ Tambah unit</button>
    </PageTitle>
    <p className="mb-4 text-sm text-muted">Unit dikelompokkan per golongan. Unit baru otomatis masuk ke halaman golongannya di website. Harga diatur di menu <b>Harga</b>.</p>
    {classes.loading || units.loading ? <p className="text-muted">Memuat…</p> : <div className="space-y-6">
      {groups.map(({ cls, list }) => <section key={cls?.id ?? 'none'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="font-display text-xl font-extrabold leading-tight">{cls ? cls.name : 'Tanpa golongan'}{cls && !cls.is_active && <span className="ml-2 text-sm font-bold text-muted">(disembunyikan)</span>}</h3>{cls && <p className="text-sm text-muted">{cls.seats_label} · {list.length} unit</p>}</div>
          {cls && <div className="flex gap-2">
            <button className={btnCls} onClick={() => setOpenClass(openClass === cls.id ? null : cls.id)}>{openClass === cls.id ? 'Tutup' : 'Ubah golongan'}</button>
            <button className={btnPrimary} onClick={() => { setDefaultClass(cls.id); setEditing('new') }}>＋ Unit</button>
          </div>}
        </div>
        {cls && openClass === cls.id && <div className="mt-3"><ClassRow c={cls} i={classes.rows.findIndex(x => x.id === cls.id)} count={classes.rows.length} rows={classes.rows} reload={reloadAll}/></div>}
        {list.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-line p-4 text-sm text-muted">Belum ada unit di golongan ini.</p> : <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {list.map((u, i) => {
            const own = photos.rows.filter(p => p.unit_id === u.id).sort((a, b) => a.sort - b.sort)
            const cover = own.find(p => p.kind === 'unit') ?? own.find(p => p.kind === 'spec')
            return <div key={u.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
              {cover ? <img src={cover.url} alt="" className="aspect-[1.4] w-full bg-[#e9eeff] object-contain p-1.5"/> : <div className="grid aspect-[1.4] w-full place-items-center bg-cream text-xs text-muted">Tanpa foto</div>}
              <div className="flex flex-1 flex-col p-3">
                <p className="font-display text-base font-extrabold leading-tight">{u.name}</p>
                <p className="mt-1 flex-1 text-sm text-muted">{u.seats ? `${u.seats} kursi` : cls?.seats_label ?? ''}{u.is_featured && ' · Unggulan'}{!u.is_active && ' · Disembunyikan'}</p>
                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  <button className={btnPrimary} onClick={() => setEditing(u.id)}>Ubah</button>
                  <button className={btnDanger} onClick={() => remove(u)}>Hapus</button>
                  <button className={btnCls} disabled={i === 0} onClick={() => move(u, -1)} aria-label="Naikkan">↑</button>
                  <button className={btnCls} disabled={i === list.length - 1} onClick={() => move(u, 1)} aria-label="Turunkan">↓</button>
                </div>
              </div>
            </div>
          })}
        </div>}
      </section>)}
    </div>}
  </>
}
