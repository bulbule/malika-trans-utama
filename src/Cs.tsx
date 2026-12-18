import { navClick } from './lib/route'
import { slugify } from './lib/slug'
import { useEffect, useRef, useState } from 'react'
import { contact } from './malika'
import { Icon, Picture, primary, outline, rupiah } from './ui'
import { priceOf } from './lib/site'
import type { SiteData } from './lib/site'

type Action = { label: string; href?: string; run?: 'price' | 'plan' }
type Msg = { from: 'bot' | 'me'; text: string; actions?: Action[] }

const STOP = new Set(['drop', 'bandara', 'hotel', 'dalam', 'kota', 'sekitarnya', 'wisata', 'ziarah', 'keliling', 'hari', 'dan', 'atau', 'yang', 'untuk', 'harga', 'tarif', 'sewa', 'bus', 'berapa', 'biaya', 'dari', 'ke', 'mau', 'ingin', 'tahu', 'info'])
const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !STOP.has(w))
const has = (t: string, ...keys: string[]) => keys.some(k => t.includes(k))
const maxSeat = (label: string) => Math.max(0, ...(label.match(/\d+/g) ?? []).map(Number))

export function answer(raw: string, data: SiteData): Msg {
  const t = raw.toLowerCase()
  const wa = `${contact.whatsapp}?text=${encodeURIComponent(`Halo Malika Trans Utama, saya ingin bertanya: ${raw}`)}`
  const waAct: Action = { label: 'Lanjut ke WhatsApp', href: wa }
  const priced = data.classes.filter(c => data.rates.some(r => r.class_id === c.id))
  const n = Number((t.match(/(\d{1,3})\s*(orang|org|penumpang|peserta|kursi|seat|pax)/) ?? [])[1])

  const menuHint = 'Ada yang bisa dibantu? Bisa tanya harga sewa, pilihan armada, fasilitas, atau cara pesan.'
  if (/(assalam|asalam|aslm|salam sejahtera)/.test(t)) return { from: 'bot', text: `Wa'alaikumussalam warahmatullahi wabarakatuh. Saya CS Malika Trans Utama (asisten otomatis). ${menuHint}` }
  if (/(siapa (kamu|anda|ini|nama)|kamu siapa|anda siapa|ini siapa|nama (kamu|anda|mu)|bot|robot|manusia|orang asli|admin asli|\bai\b)/.test(t)) return { from: 'bot', text: 'Saya CS Malika, asisten otomatis di website Malika Trans Utama. Saya bisa jawab soal harga, armada, fasilitas, dan cara pesan. Kalau mau bicara dengan admin (manusia), lanjutkan lewat WhatsApp ya.', actions: [waAct] }
  const sel = t.match(/selamat\s+(pagi|siang|sore|malam)/)
  if (sel) return { from: 'bot', text: `Selamat ${sel[1]}! Saya CS Malika Trans Utama (asisten otomatis). ${menuHint}` }
  if (/^(hai|halo|hallo|hi|hello|hey|permisi|test|tes|p|ping)\b/.test(t.trim()) || /^(hai|halo|hallo)/.test(t.trim())) return { from: 'bot', text: `Halo kak! Saya CS Malika Trans Utama (asisten otomatis). ${menuHint}` }

  if (n && has(t, 'orang', 'org', 'penumpang', 'peserta', 'pax', 'kursi', 'seat', 'muat', 'cukup', 'bus apa', 'armada apa')) {
    const sorted = [...data.classes].sort((a, b) => maxSeat(a.seats_label) - maxSeat(b.seats_label))
    const fit = sorted.find(c => maxSeat(c.seats_label) >= n)
    if (fit) return { from: 'bot', text: `Untuk ${n} orang, golongan yang pas: ${fit.name} (${fit.seats_label}). ${fit.note ? fit.note + ' ' : ''}Lihat unit dan fotonya di halaman golongan, atau cek harganya.`, actions: [{ label: `Lihat ${fit.name}`, href: `/armada/${slugify(fit.name)}` }, { label: 'Cek harga', run: 'price' }] }
    const big = sorted[sorted.length - 1]
    const cap = big ? maxSeat(big.seats_label) : 0
    return { from: 'bot', text: `${n} orang lebih dari satu bus. Kapasitas terbesar kami ${cap} kursi (${big?.name}), jadi kemungkinan perlu ${cap ? Math.ceil(n / cap) : 2} unit. Admin bisa bantu atur.`, actions: [waAct] }
  }

  if (has(t, 'harga', 'tarif', 'biaya', 'berapa', 'price', 'sewa', 'estimasi', 'bayar')) {
    if (has(t, 'dp', 'pelunasan', 'lunas', 'cara bayar', 'pembayaran', 'tol', 'parkir', 'termasuk', 'syarat', 'ketentuan')) return terms(data, waAct)
    const mw = new Set(words(t))
    const hits = data.routes.filter(r => words(r.route).some(w => mw.has(w)))
    let named = priced.filter(c => t.includes(c.name.toLowerCase()))
    named = named.filter(c => !named.some(o => o !== c && o.name.toLowerCase().includes(c.name.toLowerCase())))
    if (!named.length && has(t, 'luxury', 'vip')) named = priced.filter(c => c.name.toLowerCase().includes('luxury'))
    if (!named.length && t.includes('medium')) named = priced.filter(c => c.name.toLowerCase().includes('medium'))
    const cols = named.length ? named : priced
    if (hits.length) {
      const lines = hits.slice(0, 4).map(r => `• ${r.route} (${r.duration}): ` + cols.map(c => { const p = priceOf(data, r.id, c.id); return p ? `${c.name} ${rupiah(p)}` : null }).filter(Boolean).join(' · '))
      return { from: 'bot', text: `Tarif referensi (${data.settings.rates_label ?? 'brosur'}):\n${lines.join('\n')}\n\nIni harga acuan, konfirmasi harga terbaru dan ketersediaan ke admin.`, actions: [{ label: 'Lihat semua tarif', run: 'price' }, waAct] }
    }
    return { from: 'bot', text: 'Harga tergantung tujuan, durasi, dan jenis armada. Sebutkan tujuanmu (mis. "harga ke Bandung") atau buka tabel tarif lengkap.', actions: [{ label: 'Lihat tabel tarif', run: 'price' }, waAct] }
  }

  if (has(t, 'toilet', 'wc', 'tv', 'karaoke', 'dispenser', 'charger', 'colokan', 'smoking', 'merokok', 'fasilitas', 'ac ', 'reclining')) {
    const keys: [string, string, string[]][] = [['wc', 'Toilet', ['toilet', 'wc']], ['smoking', 'Smoking area', ['smoking', 'merokok']], ['dispenser', 'Dispenser', ['dispenser']], ['tv', 'TV', [' tv', 'tv ']], ['karaoke', 'Karaoke', ['karaoke']], ['charger', 'Port charger', ['charger', 'colokan']]]
    const asked = keys.filter(k => k[2].some(x => (' ' + t + ' ').includes(x)))
    const lines = (asked.length ? asked : keys).map(([k, label]) => {
      const us = data.units.filter(u => (u.features ?? []).includes(k)).map(u => u.name)
      return us.length ? `• ${label}: ${us.slice(0, 4).join(', ')}` : null
    }).filter(Boolean)
    return { from: 'bot', text: `Fasilitas berbeda per unit (umumnya AC, reclining seat, LCD TV, karaoke, charger HP, dispenser).${lines.length ? '\n' + lines.join('\n') : ''}\n\nCek fasilitas tiap unit di halaman golongannya, atau tanya admin untuk unit tertentu.`, actions: [{ label: 'Lihat armada', href: '/#armada' }, waAct] }
  }

  if (has(t, 'armada', 'unit', 'jenis', 'golongan', 'big bus', 'medium', 'hiace', 'sprinter', 'luxury', 'vip', 'kapasitas', 'bus apa')) {
    const lines = data.classes.map(c => `• ${c.name}: ${c.seats_label}`)
    return { from: 'bot', text: `Pilihan armada kami:\n${lines.join('\n')}\n\nBuka salah satu golongan untuk melihat unit, foto spesifikasi, dan fasilitasnya.`, actions: [{ label: 'Lihat armada', href: '/#armada' }, waAct] }
  }

  if (has(t, 'pesan', 'booking', 'reservasi', 'order', 'cara sewa', 'rencana', 'jadwal', 'tersedia', 'ketersediaan')) return { from: 'bot', text: 'Cara pesan: isi rencana perjalanan (jemput, tujuan, tanggal, jumlah rombongan), lalu kirim lewat WhatsApp. Tim Malika akan konfirmasi harga dan ketersediaan unit. Pesanan resmi setelah dikonfirmasi.', actions: [{ label: 'Rencanakan perjalanan', run: 'plan' }, waAct] }

  if (has(t, 'dp', 'pelunasan', 'lunas', 'pembayaran', 'tol', 'parkir', 'termasuk', 'syarat', 'ketentuan', 'refund', 'batal', 'lembur')) return terms(data, waAct)

  if (has(t, 'alamat', 'lokasi', 'garasi', 'kantor', 'kontak', 'telepon', 'telp', 'nomor', 'hubungi', 'email', 'jam buka', 'buka')) {
    const hrs = contact.hours.map(([d, h]) => `${d}: ${h}`).join('\n')
    return { from: 'bot', text: `Telepon/WhatsApp: ${contact.phone}\nEmail: ${contact.email}\nGarasi: ${contact.garage}\n\nJam buka:\n${hrs}`, actions: [{ label: 'WhatsApp', href: contact.whatsapp }, { label: 'Lokasi garasi', href: contact.maps }] }
  }

  if (has(t, 'terima kasih', 'makasih', 'thanks', 'oke', 'ok ')) return { from: 'bot', text: 'Sama-sama! Kalau mau lanjut bicara dengan admin, bisa lewat WhatsApp.', actions: [waAct] }

  return { from: 'bot', text: 'Maaf, saya belum bisa menjawab pertanyaan itu. Biar cepat dan tepat, lanjutkan langsung dengan admin Malika lewat WhatsApp ya.', actions: [waAct] }
}

function terms(data: SiteData, waAct: Action): Msg {
  const lines = (data.settings.rates_terms ?? '').split('\n').map(x => x.trim()).filter(Boolean)
  return { from: 'bot', text: `Ketentuan sewa:\n${lines.map(l => '• ' + l).join('\n') || 'Tanyakan ketentuan ke admin.'}`, actions: [waAct] }
}

const chips = ['Harga sewa', 'Pilihan armada', 'Fasilitas bus', 'Cara pesan', 'Lokasi & kontak']
const chipQuery: Record<string, string> = { 'Harga sewa': 'harga sewa bus', 'Pilihan armada': 'pilihan armada', 'Fasilitas bus': 'fasilitas bus', 'Cara pesan': 'cara pesan', 'Lokasi & kontak': 'lokasi dan kontak' }

export default function Cs({ data, lift = false, onPrice, onPlan }: { data: SiteData; lift?: boolean; onPrice: () => void; onPlan: () => void }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'bot', text: 'Halo, saya CS Malika (asisten otomatis). Ada yang bisa dibantu soal sewa bus?' }])
  const end = useRef<HTMLDivElement>(null)
  const floater = useRef<HTMLDivElement>(null)
  const [bubble, setBubble] = useState(false)
  const [frame, setFrame] = useState(0)
  const dismissed = useRef(false)
  useEffect(() => { for (const n of [1, 2, 3]) new Image().src = `/images/cs-${n}.webp` }, [])
  // Balon sapaan: muncul sebentar, lalu muncul lagi berkala selama chat tertutup.
  useEffect(() => {
    if (open) { setBubble(false); return }
    let hide = 0
    const show = () => { if (dismissed.current) return; setBubble(true); hide = window.setTimeout(() => setBubble(false), 7000) }
    const first = window.setTimeout(show, 1800)
    const again = window.setInterval(show, 32000)
    return () => { clearTimeout(first); clearTimeout(hide); clearInterval(again) }
  }, [open])
  // Gerakan melambai saat balon tampil.
  useEffect(() => {
    if (!bubble) { setFrame(0); return }
    const t = window.setInterval(() => setFrame(f => (f === 1 ? 0 : 1)), 520)
    setFrame(1)
    return () => clearInterval(t)
  }, [bubble])
  // Melayang halus mengikuti scroll: tertinggal sedikit lalu kembali pelan.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let last = window.scrollY, off = 0, raf = 0
    const onScroll = () => {
      const d = window.scrollY - last
      last = window.scrollY
      off = Math.max(-46, Math.min(46, off - d * 0.5))
    }
    const tick = () => {
      off *= 0.92
      if (Math.abs(off) < 0.05) off = 0
      if (floater.current) floater.current.style.transform = `translate3d(0, ${off.toFixed(2)}px, 0)`
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    raf = requestAnimationFrame(tick)
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs, typing, open])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  function send(q: string) {
    const v = q.trim()
    if (!v || typing) return
    setText('')
    setMsgs(m => [...m, { from: 'me', text: v }])
    setTyping(true)
    setTimeout(() => { setMsgs(m => [...m, answer(v, data)]); setTyping(false) }, 450)
  }
  function act(a: Action) {
    if (a.run === 'price') { setOpen(false); onPrice() }
    if (a.run === 'plan') { setOpen(false); onPlan() }
  }
  const pos = lift ? 'bottom-[calc(76px+env(safe-area-inset-bottom))] lg:bottom-6' : 'bottom-5'

  return <>
    {!open && <div ref={floater} className={`fixed right-4 z-30 will-change-transform ${pos}`}>
      {bubble && <div className="cs-anim absolute right-0 bottom-full mb-3 w-max max-w-[72vw] animate-[cs-pop_.35s_ease-out_both]">
        <button onClick={() => setOpen(true)} className="relative rounded-2xl bg-white px-3.5 py-2 text-left text-sm font-bold text-ink shadow-[0_8px_24px_-6px_#10205a77] ring-1 ring-line">
          Halo kang, admin disini 👋
          <span aria-hidden="true" className="absolute -bottom-1.5 right-6 size-3 rotate-45 border-r border-b border-line bg-white"/>
        </button>
        <button aria-label="Tutup sapaan" onClick={() => { dismissed.current = true; setBubble(false) }} className="absolute -top-2 -left-2 grid size-6 place-items-center rounded-full bg-ink text-white shadow"><Icon name="close" size={12}/></button>
      </div>}
      <button onClick={() => setOpen(true)} aria-label="Chat dengan CS Malika" className="cs-anim relative block animate-[cs-bob_3.6s_ease-in-out_infinite] rounded-full">
        <span className={`cs-anim relative block size-[68px] overflow-hidden rounded-full bg-[#e9eeff] shadow-[0_10px_28px_-6px_#10205a99] ring-[3px] ring-white ${bubble ? 'animate-[cs-wiggle_1s_ease-in-out_infinite]' : ''}`}>
          <Picture src={`cs-${frame === 1 ? 2 : 1}`} alt="" fallback="CS" className="size-full scale-[1.12] object-cover object-[50%_18%]"/>
        </span>
        <span className="absolute right-0.5 bottom-0.5 size-4 rounded-full border-[3px] border-white bg-[#1faa59]"/>
      </button>
    </div>}
    {open && <section aria-label="Chat CS Malika" className={`fixed right-3 left-3 z-30 flex max-h-[min(640px,calc(100dvh-110px))] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_20px_60px_-10px_#10205a99] ring-1 ring-line sm:left-auto sm:w-[380px] ${lift ? 'bottom-[calc(76px+env(safe-area-inset-bottom))] lg:bottom-6' : 'bottom-5'}`}>
      <header className="flex items-center gap-3 bg-[#101d64] px-4 py-3 text-white">
        <Picture src="cs-3" alt="" fallback="CS" className="size-11 rounded-full bg-[#e9eeff] object-cover object-[50%_18%]"/>
        <div className="min-w-0 flex-1 leading-tight"><b className="block font-display text-base font-extrabold">CS Malika</b><span className="text-xs text-[#c9d4ff]">Asisten otomatis · Malika Trans Utama</span></div>
        <button aria-label="Tutup chat" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full hover:bg-white/15"><Icon name="close"/></button>
      </header>
      <div className="min-h-[220px] flex-1 space-y-3 overflow-y-auto bg-cream p-3" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={m.from === 'me' ? 'flex justify-end' : 'flex justify-start'}>
          <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.from === 'me' ? 'bg-brand-blue text-white' : 'bg-white text-ink ring-1 ring-line'}`}>
            <p className="whitespace-pre-line">{m.text}</p>
            {m.actions && <div className="mt-2 flex flex-wrap gap-1.5">{m.actions.map(a => a.href
              ? <a key={a.label} href={a.href} target={a.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" onClick={e => { if (!a.href!.startsWith('http')) { setOpen(false); if (a.href!.startsWith('/')) navClick(e) } }} className={`${a.label.includes('WhatsApp') ? primary : outline} !min-h-9 !px-3 !text-xs`}>{a.label}</a>
              : <button key={a.label} onClick={() => act(a)} className={`${outline} !min-h-9 !px-3 !text-xs`}>{a.label}</button>)}</div>}
          </div>
        </div>)}
        {typing && <div className="flex"><div className="rounded-2xl bg-white px-4 py-3 text-sm text-muted ring-1 ring-line">mengetik…</div></div>}
        {msgs.length === 1 && <div className="flex flex-wrap gap-1.5 pt-1">{chips.map(c => <button key={c} onClick={() => send(chipQuery[c])} className="rounded-full border border-brand-blue/40 bg-white px-3 py-1.5 text-sm font-bold text-brand-blue hover:bg-[#ecf0ff]">{c}</button>)}</div>}
        <div ref={end}/>
      </div>
      <div className="border-t border-line bg-white p-2.5">
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); send(text) }}>
          <input value={text} onChange={e => setText(e.target.value)} maxLength={200} placeholder="Tulis pertanyaan…" aria-label="Pertanyaan" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 text-sm"/>
          <button className={`${primary} !min-h-11 !px-4`} aria-label="Kirim"><Icon name="arrow" size={18}/></button>
        </form>
        <a href={contact.whatsapp} target="_blank" rel="noreferrer" className="mt-2 flex min-h-10 items-center justify-center gap-2 rounded-xl text-sm font-bold text-brand-blue hover:bg-[#ecf0ff]"><Icon name="chat" size={17}/> Lanjut chat dengan admin di WhatsApp</a>
      </div>
    </section>}
  </>
}
