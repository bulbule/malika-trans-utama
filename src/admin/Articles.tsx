import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Article, Destination } from '../lib/site'
import { Markdown } from '../lib/markdown'
import { Card, Label, PageTitle, PhotoUploader, btnCls, btnDanger, btnPrimary, errText, inputCls, notify, removeImage, useTable } from './ui'

const slugify = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100)

function Editor({ article, destinations, onBack, onSaved }: { article: Article | null; destinations: Destination[]; onBack: () => void; onSaved: () => void }) {
  const [d, setD] = useState({
    title: article?.title ?? '', slug: article?.slug ?? '', excerpt: article?.excerpt ?? '', content: article?.content ?? '',
    cover_url: article?.cover_url ?? null as string | null, cover_path: article?.cover_path ?? null as string | null,
    destination_id: article?.destination_id ?? null as number | null, status: (article?.status ?? 'draft') as 'draft' | 'published',
  })
  const [slugTouched, setSlugTouched] = useState(!!article)
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const ta = useRef<HTMLTextAreaElement>(null)
  const trash = useRef<string[]>([])

  function wrap(before: string, after: string, placeholder: string) {
    const el = ta.current
    if (!el) return
    const s = el.selectionStart, e = el.selectionEnd
    const sel = d.content.slice(s, e) || placeholder
    setD({ ...d, content: d.content.slice(0, s) + before + sel + after + d.content.slice(e) })
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length) })
  }
  function linePrefix(prefix: string) {
    const el = ta.current
    if (!el) return
    const start = d.content.lastIndexOf('\n', el.selectionStart - 1) + 1
    setD({ ...d, content: d.content.slice(0, start) + prefix + d.content.slice(start) })
    requestAnimationFrame(() => el.focus())
  }
  function insertAtCursor(text: string) {
    const pos = ta.current?.selectionStart ?? d.content.length
    setD(prev => ({ ...prev, content: prev.content.slice(0, pos) + text + prev.content.slice(pos) }))
  }
  function link() {
    const url = prompt('Alamat tautan (diawali https://)')
    if (url) wrap('[', `](${url.trim()})`, 'teks tautan')
  }

  async function save(status: 'draft' | 'published') {
    const title = d.title.trim()
    const slug = d.slug.trim()
    if (!title) return notify('Judul wajib diisi.', 'err')
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return notify('Alamat artikel hanya boleh huruf kecil, angka, dan tanda minus (-).', 'err')
    setBusy(true)
    const now = new Date().toISOString()
    const values = {
      title, slug, excerpt: d.excerpt.trim(), content: d.content, cover_url: d.cover_url, cover_path: d.cover_path,
      destination_id: d.destination_id, status, updated_at: now,
      published_at: status === 'published' ? (article?.published_at ?? now) : (article?.published_at ?? null),
    }
    const res = article ? await supabase.from('articles').update(values).eq('id', article.id) : await supabase.from('articles').insert(values)
    setBusy(false)
    if (res.error) return notify(res.error.code === '23505' ? 'Alamat artikel sudah dipakai artikel lain. Ubah alamatnya.' : errText(res.error), 'err')
    for (const p of trash.current) if (p !== d.cover_path) await removeImage(p)
    trash.current = []
    notify(status === 'published' ? 'Artikel terbit.' : 'Draf disimpan.')
    onSaved()
  }

  async function removeArticle() {
    if (!article || !confirm(`Hapus artikel "${article.title}"?`)) return
    const { error } = await supabase.from('articles').delete().eq('id', article.id)
    if (error) return notify(errText(error), 'err')
    await removeImage(article.cover_path)
    onSaved()
  }

  const tb = 'min-h-9 rounded-md border border-line bg-white px-2.5 text-sm font-bold hover:bg-cream'
  return <>
    <PageTitle title={article ? 'Ubah Artikel' : 'Artikel Baru'}><button className={btnCls} onClick={onBack}>← Kembali ke daftar</button></PageTitle>
    <Card>
      <Label text="Judul"><input className={inputCls} maxLength={160} value={d.title} onChange={e => setD({ ...d, title: e.target.value, slug: slugTouched ? d.slug : slugify(e.target.value) })}/></Label>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Label text="Alamat artikel" hint="(otomatis dari judul)"><input className={inputCls} maxLength={100} value={d.slug} onChange={e => { setSlugTouched(true); setD({ ...d, slug: e.target.value }) }}/></Label>
        <Label text="Terkait destinasi" hint="(tombol pesan mengisi tujuan otomatis)"><select className={inputCls} value={d.destination_id ?? ''} onChange={e => setD({ ...d, destination_id: e.target.value ? Number(e.target.value) : null })}><option value="">Tidak terkait destinasi</option>{destinations.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Label>
      </div>
      <Label text="Ringkasan" hint="(tampil di kartu artikel)" className="mt-3"><textarea className={inputCls} rows={2} maxLength={400} value={d.excerpt} onChange={e => setD({ ...d, excerpt: e.target.value })}/></Label>

      <div className="mt-3">
        <p className="text-sm font-bold">Foto sampul</p>
        {d.cover_url && <img src={d.cover_url} alt="" className="mt-2 aspect-[1.8] w-full max-w-sm rounded-xl object-cover"/>}
        <div className="mt-2 flex flex-wrap gap-2">
          <PhotoUploader folder="artikel" label={d.cover_url ? 'Ganti sampul' : 'Unggah sampul'} onUploaded={r => { if (d.cover_path) trash.current.push(d.cover_path); setD(prev => ({ ...prev, cover_url: r.url, cover_path: r.path })) }}/>
          {d.cover_url && <button className={btnDanger} onClick={() => { if (d.cover_path) trash.current.push(d.cover_path); setD({ ...d, cover_url: null, cover_path: null }) }}>Hapus sampul</button>}
        </div>
      </div>

      <div className="mt-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm font-bold">Isi artikel</span>
          <button type="button" className={tb} onClick={() => linePrefix('## ')}>Judul</button>
          <button type="button" className={tb} onClick={() => wrap('**', '**', 'teks tebal')}><b>B</b></button>
          <button type="button" className={tb} onClick={() => wrap('*', '*', 'teks miring')}><i>I</i></button>
          <button type="button" className={tb} onClick={() => linePrefix('- ')}>• Daftar</button>
          <button type="button" className={tb} onClick={() => linePrefix('> ')}>Kutipan</button>
          <button type="button" className={tb} onClick={link}>Tautan</button>
          <PhotoUploader folder="artikel" label="Sisipkan foto" onUploaded={r => insertAtCursor(`\n\n![foto](${r.url})\n\n`)}/>
          <span className="grow"/>
          <button type="button" className={tb} aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? 'Kembali menulis' : 'Pratinjau'}</button>
        </div>
        {preview
          ? <div className="mt-2 min-h-[300px] rounded-xl border border-line bg-white p-4"><h1 className="font-display text-3xl font-extrabold">{d.title || 'Judul artikel'}</h1>{d.cover_url && <img src={d.cover_url} alt="" className="mt-3 aspect-[1.8] w-full rounded-xl object-cover"/>}<Markdown source={d.content}/></div>
          : <textarea ref={ta} className={`${inputCls} mt-2 min-h-[320px] font-mono leading-relaxed`} value={d.content} maxLength={60000} onChange={e => setD({ ...d, content: e.target.value })} placeholder="Tulis artikel di sini. Pisahkan paragraf dengan baris kosong."/>}
        <details className="mt-2 text-sm text-muted"><summary className="cursor-pointer font-bold text-ink">Cara menulis</summary>
          <p className="mt-1">Gunakan tombol di atas atau ketik langsung: <code>## Judul bagian</code>, <code>**tebal**</code>, <code>*miring*</code>, <code>- poin daftar</code>, <code>[teks](https://alamat)</code>, <code>&gt; kutipan</code>. Foto disisipkan dengan tombol “Sisipkan foto” di posisi kursor.</p></details>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <span className="text-sm font-bold">Status: {d.status === 'published' ? 'Terbit' : 'Draf'}</span>
        <span className="grow"/>
        {article && <button className={btnDanger} onClick={removeArticle}>Hapus</button>}
        {d.status === 'published'
          ? <><button className={btnCls} disabled={busy} onClick={() => save('draft')}>Jadikan draf</button><button className={btnPrimary} disabled={busy} onClick={() => save('published')}>Simpan perubahan</button></>
          : <><button className={btnCls} disabled={busy} onClick={() => save('draft')}>Simpan draf</button><button className={btnPrimary} disabled={busy} onClick={() => save('published')}>Terbitkan</button></>}
      </div>
      {article?.status === 'published' && <p className="mt-2 text-sm"><a className="font-bold text-brand-blue hover:underline" href={`#/inspirasi/${article.slug}`} target="_blank" rel="noreferrer">Lihat artikel di website ↗</a></p>}
    </Card>
  </>
}

export default function Articles() {
  const articles = useTable<Article>('articles', 'created_at', false)
  const dests = useTable<Destination>('destinations')
  const [editing, setEditing] = useState<number | 'new' | null>(null)

  if (editing !== null) {
    const a = editing === 'new' ? null : articles.rows.find(x => x.id === editing) ?? null
    return <Editor key={String(editing)} article={a} destinations={dests.rows} onBack={() => setEditing(null)} onSaved={async () => { await articles.reload(); setEditing(null) }}/>
  }
  return <>
    <PageTitle title="Artikel Inspirasi Perjalanan"><button className={btnPrimary} onClick={() => setEditing('new')}>＋ Tulis artikel</button></PageTitle>
    <p className="mb-3 text-sm text-muted">Artikel yang terbit tampil di bagian “Artikel & Tips Perjalanan” website dan berakhir dengan tombol pemesanan.</p>
    {articles.loading ? <p className="text-muted">Memuat…</p> : articles.rows.length === 0 ? <Card><p className="text-muted">Belum ada artikel.</p></Card> : <div className="space-y-3">
      {articles.rows.map(a => <Card key={a.id} className="flex flex-wrap items-center gap-3">
        {a.cover_url ? <img src={a.cover_url} alt="" className="h-16 w-24 rounded-lg object-cover"/> : <div className="grid h-16 w-24 place-items-center rounded-lg bg-cream text-xs text-muted">Tanpa sampul</div>}
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-extrabold leading-tight">{a.title}</p>
          <p className="text-sm text-muted"><span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-extrabold ${a.status === 'published' ? 'bg-[#e3f4ea] text-[#0f6b3a]' : 'bg-[#eceef3] text-muted'}`}>{a.status === 'published' ? 'Terbit' : 'Draf'}</span>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(a.published_at ?? a.created_at))}</p>
        </div>
        <button className={btnPrimary} onClick={() => setEditing(a.id)}>Ubah</button>
      </Card>)}
    </div>}
  </>
}
