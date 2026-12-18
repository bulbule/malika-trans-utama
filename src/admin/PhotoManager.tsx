import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Photo } from '../lib/site'
import { btnCls, btnDanger, Check, errText, inputCls, notify, PhotoUploader, removeImage, reorder } from './ui'

export default function PhotoManager({ unitId, kind, title, hint, showGalleryToggle }: { unitId: number | null; kind: Photo['kind']; title: string; hint?: string; showGalleryToggle: boolean }) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)
  const maxSort = useRef(0)

  async function load() {
    let q = supabase.from('photos').select('*').eq('kind', kind).order('sort')
    q = unitId == null ? q.is('unit_id', null) : q.eq('unit_id', unitId)
    const { data, error } = await q
    if (error) notify(errText(error), 'err')
    const list = (data ?? []) as Photo[]
    maxSort.current = list.reduce((m, p) => Math.max(m, p.sort), 0)
    setPhotos(list)
    setLoading(false)
  }
  useEffect(() => { setLoading(true); void load() }, [unitId, kind])

  async function add(r: { url: string; path: string }) {
    maxSort.current += 10
    const { error } = await supabase.from('photos').insert({ unit_id: unitId, kind, url: r.url, storage_path: r.path, caption: '', in_gallery: kind === 'general', sort: maxSort.current })
    if (error) { await removeImage(r.path); throw error }
    await load()
  }
  async function patch(id: number, values: Partial<Photo>) {
    const { error } = await supabase.from('photos').update(values).eq('id', id)
    if (error) return notify(errText(error), 'err')
    setPhotos(photos.map(p => (p.id === id ? { ...p, ...values } : p)))
  }
  async function remove(p: Photo) {
    if (!confirm('Hapus foto ini?')) return
    const { error } = await supabase.from('photos').delete().eq('id', p.id)
    if (error) return notify(errText(error), 'err')
    await removeImage(p.storage_path)
    await load()
  }
  async function move(i: number, dir: number) {
    try { await reorder('photos', photos, i, i + dir); await load() } catch (e) { notify(errText(e), 'err') }
  }

  return <section className="mt-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h4 className="font-display text-base font-extrabold">{title}</h4>{hint && <p className="text-sm text-muted">{hint}</p>}</div>
      <PhotoUploader folder={unitId == null ? 'galeri' : `unit-${unitId}`} multiple label="Tambah foto" onUploaded={add}/>
    </div>
    {loading ? <p className="mt-2 text-sm text-muted">Memuat foto…</p> : photos.length === 0 ? <p className="mt-2 text-sm text-muted">Belum ada foto.</p> : <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {photos.map((p, i) => <div key={p.id} className="overflow-hidden rounded-xl border border-line bg-cream">
        <img src={p.url} alt={p.caption} loading="lazy" className="aspect-[1.5] w-full bg-white object-cover"/>
        <div className="space-y-2 p-2.5">
          <input aria-label="Keterangan foto" className={inputCls} placeholder="Keterangan foto" defaultValue={p.caption} maxLength={200} onBlur={e => { if (e.target.value !== p.caption) void patch(p.id, { caption: e.target.value }) }}/>
          {showGalleryToggle && <Check checked={p.in_gallery} onChange={v => patch(p.id, { in_gallery: v })} label="Tampil di galeri website"/>}
          <div className="flex flex-wrap gap-1.5">
            <button className={btnCls} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Geser ke depan">←</button>
            <button className={btnCls} disabled={i === photos.length - 1} onClick={() => move(i, 1)} aria-label="Geser ke belakang">→</button>
            <button className={btnDanger} onClick={() => remove(p)}>Hapus</button>
          </div>
        </div>
      </div>)}
    </div>}
  </section>
}
