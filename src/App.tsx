import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { busNames, contact, official } from './malika'
import { Brand, Icon, Picture, SectionHeading, outline, primary, rupiah, wrap } from './ui'
import type { Glyph } from './ui'
import { supabase } from './lib/supabase'
import { FEATURES, featureLabel, fetchArticle, priceOf, useSiteData } from './lib/site'
import type { Article, FleetClass, SiteData, Unit } from './lib/site'
import { Markdown } from './lib/markdown'
import Cs from './Cs'
import { trackView } from './lib/track'
import { PLAN_KEY, go, navClick, startPlan, useHash, usePath } from './lib/route'
import { slugify } from './lib/slug'
import { applyMeta } from './lib/meta'

const Admin = lazy(() => import('./admin/Admin'))

const slides = [
  { label: 'Home', icon: 'home', kicker: 'Sewa bus pariwisata · Jabodetabek', title: 'Malika Trans', accent: 'Utama.', detail: 'Sahabat setia dalam perjalanan Anda. Sewa bus untuk wisata, ziarah, kunjungan instansi, dan perjalanan rombongan.', image: 'malika-bus' },
  { label: 'Profile', icon: 'shield', kicker: 'Tentang Malika', title: 'Kenali Malika', accent: 'Trans Utama.', detail: 'Layanan sewa bus untuk perjalanan bersama. Atur lokasi jemput, tujuan, dan jadwal sesuai kebutuhan rombonganmu.', image: 'malika-bus' },
  { label: 'Armada', icon: 'bus', kicker: 'Armada Malika', title: 'Pilihan Armada', accent: '8–59 Kursi.', detail: 'Pilih Big Bus, Medium Bus, Hiace Premio, atau Sprinter sesuai kebutuhan rombongan.', image: 'malika-fleet' },
  { label: 'Fasilitas', icon: 'seat', kicker: 'Kenyamanan di perjalanan', title: 'Fasilitas', accent: 'Bus Malika.', detail: 'AC, reclining seat, LCD TV, karaoke, pengisi daya HP, dan dispenser tercantum di brosur. Fasilitas berbeda menurut unit.', image: 'malika-fleet' },
  { label: 'Price List', icon: 'calendar', kicker: 'Penawaran sewa', title: 'Cek tarif', accent: 'perjalanan.', detail: 'Lihat tarif referensi dari brosur resmi 2024 dan hubungi hotline untuk harga serta ketersediaan terbaru.', image: 'malika-bus' },
] as const
const menu = [
  { label: 'Home', id: 'beranda', icon: 'home' },
  { label: 'Profile', id: 'profile', icon: 'shield' },
  { label: 'Armada', id: 'armada', icon: 'bus' },
  { label: 'Fasilitas', id: 'fasilitas', icon: 'seat' },
  { label: 'Price List', id: 'rencana', icon: 'calendar' },
  { label: 'Galeri', id: 'galeri', icon: 'star' },
  { label: 'Inspirasi', id: 'destinasi', icon: 'pin' },
  { label: 'Hubungi Kami', id: 'kontak', icon: 'chat' },
] as const
const contactItem = menu.find(m => m.id === 'kontak')!
const facilities = [
  { icon: 'seat', title: 'Kenyamanan Kabin', detail: 'AC, reclining seat, pengisi daya HP, dan dispenser.' },
  { icon: 'star', title: 'Hiburan Kabin', detail: 'LCD TV dan karaoke, sesuai unit yang digunakan.' },
  { icon: 'bus', title: 'Fasilitas per Unit', detail: 'Toilet dan area merokok tersedia pada konfigurasi Big Bus tertentu.' },
] as const
const benefits = [
  { icon: 'bus', title: 'Armada Lengkap', detail: 'Unit bervariasi, sesuai kebutuhan rombongan' },
  { icon: 'users', title: 'Sewa Rombongan', detail: 'Wisata, study tour, dan gathering' },
  { icon: 'pin', title: 'Rute Pilihanmu', detail: 'Tentukan titik jemput dan tujuan' },
  { icon: 'calendar', title: 'Jadwal Fleksibel', detail: 'Rencanakan tanggal berangkat' },
] as const
function Field({ name, icon, children }: { name: string; icon: Glyph; children: ReactNode }) {
  return <label className="flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-white px-3 py-1.5 focus-within:border-ink">
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-cream text-brand-blue"><Icon name={icon} size={17}/></span>
    <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-muted">{name}</span>{children}</span>
  </label>
}
const input = 'min-h-11 w-full min-w-0 bg-transparent text-sm font-extrabold text-ink placeholder:font-semibold placeholder:text-muted'

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function Home({ data }: { data: SiteData }) {
  const [name, setName] = useState('')
  const [source, setSource] = useState('website')
  const [saved, setSaved] = useState(false)
  const [trap, setTrap] = useState('')
  const [unitOpen, setUnitOpen] = useState<Unit | null>(null)
  const [sent, setSent] = useState(false)
  const planDialog = useRef<HTMLDialogElement>(null)
  const priceDialog = useRef<HTMLDialogElement>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [date, setDate] = useState('')
  const [passengers, setPassengers] = useState('25')
  const [active, setActive] = useState(0)
  const [view, setView] = useState<string>('beranda')
  const [showAll, setShowAll] = useState(false)
  const [photo, setPhoto] = useState(0)
  const [rateType, setRateType] = useState(0)
  const [rateGroup, setRateGroup] = useState(0)
  const [vehicle, setVehicle] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [error, setError] = useState('')
  const photoDialog = useRef<HTMLDialogElement>(null)
  const lastSaved = useRef('')
  const pickup = useRef<HTMLInputElement>(null)
  const destination = useRef<HTMLInputElement>(null)
  const count = Number(passengers)
  const slide = slides[active]
  const { classes, units, photos, routes, destinations, articles, settings } = data
  const pricedClasses = classes.filter(c => data.rates.some(r => r.class_id === c.id))
  const groupTitles = [...new Set(routes.map(r => r.group_title))]
  const cls = pricedClasses[Math.min(rateType, pricedClasses.length - 1)]
  const groupTitle = groupTitles[Math.min(rateGroup, groupTitles.length - 1)]
  const visibleRoutes = routes.filter(r => r.group_title === groupTitle)
  const termLines = (settings.rates_terms ?? '').split('\n').map(t => t.trim()).filter(Boolean)
  const galleryPhotos = photos.filter(p => p.in_gallery)
  const photosOf = (unitId: number, kind: 'unit' | 'spec') => photos.filter(p => p.unit_id === unitId && p.kind === kind)
  const featuredUnits = units.filter(u => u.is_featured)
  const cardDestinations = destinations.filter(d => d.show_card)
  const otherDestinations = destinations.filter(d => !d.show_card)
  const dateText = date ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(`${date}T12:00:00`)) : ''
  const message = `Halo Malika Trans Utama, saya ingin meminta penawaran sewa kendaraan.${name.trim() ? `\nNama: ${name.trim()}` : ''}\nJemput: ${from.trim()}\nTujuan: ${to.trim()}\nBerangkat: ${dateText}\nRombongan: ${count} orang\nArmada: ${vehicle || 'Mohon rekomendasi'}`
  const waUrl = `${contact.whatsapp}?text=${encodeURIComponent(message)}`
  const plan = (place?: string, requestedVehicle?: string, src?: string) => {
    if (place) setTo(place)
    if (requestedVehicle) setVehicle(requestedVehicle)
    setSource(src ?? (place ? `destinasi:${place}` : requestedVehicle ? `armada:${requestedVehicle}` : 'website'))
    setError('')
    setSent(false)
    setCopyStatus('')
    priceDialog.current?.close()
    planDialog.current?.showModal()
  }
  const navigate = (id: string) => {
    setView(id)
    if (id === 'beranda') setActive(0)
  }
  const openPhoto = (index: number) => {
    setPhoto(index)
    photoDialog.current?.showModal()
  }
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PLAN_KEY)
      if (raw) {
        sessionStorage.removeItem(PLAN_KEY)
        const p = JSON.parse(raw) as { place?: string; source?: string; vehicle?: string }
        setTimeout(() => plan(p.place || undefined, p.vehicle || undefined, p.source || undefined), 120)
        return
      }
    } catch { /* abaikan */ }
    const id = window.location.hash.slice(1)
    if (id && !id.startsWith('/')) setTimeout(() => document.getElementById(id)?.scrollIntoView(), 80)
  }, [])
  async function copyQuote() {
    try {
      await navigator.clipboard.writeText(message)
      setCopyStatus('Ringkasan berhasil disalin.')
    } catch {
      setCopyStatus('Tidak bisa menyalin otomatis. Pilih dan salin teks ringkasan secara manual.')
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!from.trim() || !to.trim()) {
      setError('Masukkan lokasi jemput dan tujuan perjalanan.')
      ;(!from.trim() ? pickup : destination).current?.focus()
      return
    }
    setError('')
    setCopyStatus('')
    setSaved(false)
    if (!trap && lastSaved.current !== message) {
      lastSaved.current = message
      void supabase.from('bookings').insert({ name: name.trim(), pickup: from.trim(), destination: to.trim(), depart_date: date || null, passengers: count, vehicle, source }).then(({ error }) => setSaved(!error), () => setSaved(false))
    }
    setSent(true)
    const w = window.open(waUrl, '_blank')
    if (w) w.opener = null
  }

  return <div id="beranda" className="min-h-screen bg-cream pb-[calc(64px+env(safe-area-inset-bottom))] text-ink lg:pb-0">
    <a href="#rencana" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Lewati ke formulir perjalanan</a>
    <header className="bg-white">
      <div className={`${wrap} flex h-[70px] items-center justify-between gap-4 md:h-[76px]`}>
        <Brand onHome={() => { navigate('beranda'); window.scrollTo({ top: 0 }) }}/>
        <nav className="hidden items-center gap-5 lg:flex xl:gap-8" aria-label="Navigasi utama">
          {menu.map(({ label, id }) => <a key={id} href={`#${id}`} onClick={() => navigate(id)} aria-current={view === id ? 'location' : undefined} className={`relative flex min-h-11 items-center whitespace-nowrap text-sm font-bold hover:text-brand-blue ${view === id ? 'text-brand-blue after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand-red' : 'text-muted'}`}>{label}</a>)}
        </nav>
        <a href={contact.whatsapp} target="_blank" rel="noreferrer" className={`${primary} !px-3 md:!px-4`}><Icon name="chat" size={18}/> WhatsApp</a>
      </div>
    </header>

    <main>
      <section aria-label="Slide Malika Trans Utama" className="relative isolate overflow-hidden bg-[linear-gradient(117deg,#0a1239_8%,#101d64_59%,#182ca6_100%)] text-white">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full" viewBox="0 0 1440 600" preserveAspectRatio="xMidYMid slice">
          <path d="M985 0h195L792 600H595z" fill="#354def" opacity=".20"/><path d="M1255 0h35L902 600h-35z" fill="#879cff" opacity=".24"/><path d="M1440 80v77l-315 443h-51z" fill="#dc1538"/><path d="M1440 171v16l-294 413h-11z" fill="#fff"/><path d="M0 525 660 600H0z" fill="#192b92" opacity=".42"/>
        </svg>
        <div className={`${wrap} pt-9 pb-7 md:pt-12 md:pb-9 lg:pt-[68px]`}>
          <div id="malika-slide" aria-live="polite">
            <div key={slide.label} className="grid animate-[malika-in_.5s_ease-out_both] items-center gap-5 md:min-h-[345px] md:grid-cols-[.83fr_1.17fr] md:gap-2">
              <div>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#8796dc] bg-[#121e55] px-3.5 py-1.5 text-xs font-extrabold tracking-[.14em] uppercase"><span className="size-2 rounded-full bg-[#ff4967]"/> {slide.kicker}</div>
                <h1 className="font-display text-[clamp(2.45rem,5.5vw,5.1rem)] leading-[.99] font-extrabold tracking-[-.065em]">{slide.title}<br/><span className="text-[#ff7890]">{slide.accent}</span></h1>
                <p className="mt-4 max-w-[420px] text-base leading-relaxed text-[#e1e9ff] sm:text-lg">{slide.detail}</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <a className={primary} href={`#${(active === 0 ? contactItem : menu[active]).id}`} onClick={() => navigate((active === 0 ? contactItem : menu[active]).id)}>{['Hubungi Kami', 'Lihat Profile', 'Lihat Armada', 'Lihat Fasilitas', 'Lihat Daftar Harga'][active]} <Icon name="arrow" size={18}/></a>
                  {active === 0 && <a href="#armada" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#a0aee9] bg-[#121e55] px-4 text-sm font-bold hover:bg-[#20317b]" onClick={() => navigate('armada')}>Lihat Armada <Icon name="diagonal" size={16}/></a>}
                </div>
              </div>
              <div className="relative isolate">
                <span aria-hidden="true" className="absolute inset-x-[8%] bottom-[7%] -z-10 h-10 rounded-[50%] bg-[#050821] blur-xl"/>
                <Picture key={slide.image} src={slide.image} alt="Jetbus 5 Malika Wisata dengan livery merah, putih, dan biru" className={`aspect-[1.92] w-full ${slide.image === 'malika-fleet' ? 'rounded-2xl border border-white/25 object-cover shadow-2xl' : 'object-contain drop-shadow-[0_20px_15px_#030920aa] md:animate-[malika-coach_.75s_ease-out_both]'}`}/>
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-white/25 pt-2 md:mt-6">
            <div className="flex items-center gap-0.5" aria-label="Pilih slide">{slides.map(({ label }, i) => <button key={label} aria-label={`Slide ${i+1}: ${label}`} aria-pressed={i === active} aria-controls="malika-slide" onClick={() => setActive(i)} className="grid min-h-11 min-w-11 place-items-center rounded-lg"><span className={`h-1.5 rounded-full transition-all ${i === active ? 'w-8 bg-[#ff7890]' : 'w-4 bg-[#b3bfff]'}`}/></button>)}</div>
            <div className="flex items-center gap-2"><span className="mr-1 text-sm font-bold text-[#e1e9ff]">0{active+1} / 0{slides.length}</span><button className="grid size-11 place-items-center rounded-full border border-[#a0aee9] bg-[#121e55] hover:bg-[#20317b]" aria-label="Slide sebelumnya" onClick={() => setActive((active+slides.length-1)%slides.length)}><span className="rotate-180"><Icon name="arrow" size={18}/></span></button><button className="grid size-11 place-items-center rounded-full border border-[#a0aee9] bg-[#121e55] hover:bg-[#20317b]" aria-label="Slide berikutnya" onClick={() => setActive((active+1)%slides.length)}><Icon name="arrow" size={18}/></button></div>
          </div>
        </div>
      </section>

      <section id="profile" aria-labelledby="profile-title" className={`${wrap} grid scroll-mt-6 items-center gap-7 py-12 md:grid-cols-[1fr_.9fr] md:py-16`}>
        <div>
          <SectionHeading id="profile-title" tag="Selamat datang di website resmi" title="Malika Trans Utama">
            <p>Malika Wisata melayani sewa bus untuk sekolah dan masyarakat di Jabodetabek, mulai dari wisata, ziarah, dan perjalanan religi hingga kunjungan instansi dan charter rombongan.</p>
            <p>Nama bus terinspirasi dari para sahabat Rasulullah SAW, termasuk Khulafaur Rasyidin. Malika berharap perjalanan, terutama untuk sekolah, juga jadi kesempatan mengenal kisah dan keteladanan mereka.</p>
          </SectionHeading>
          <a href="#armada" className={`${outline} mt-5`} onClick={() => navigate('armada')}>Kenali Armada Kami <Icon name="arrow" size={17}/></a>
          <details className="mt-4 rounded-xl border border-line bg-white px-4">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-extrabold">Struktur Organisasi</summary>
            <Picture src="malika-org" alt="Direktur membawahi manajer keuangan, operasional, dan pemasaran. Bagian terkait mencakup administrasi, mandor bengkel pool, agen pemasaran, serta sopir dan kernet." className="mx-auto max-h-72 w-full object-contain"/>
            <a href={`${official}/struktur`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-blue hover:underline">Tugas setiap bagian <Icon name="diagonal" size={16}/></a>
          </details>
        </div>
        <Picture src="malika-bus" alt="Bus pariwisata Jetbus 5 Malika Wisata" className="aspect-[1.9] w-full rounded-2xl border border-line bg-[#e9eeff] object-contain p-4 sm:p-6"/>
      </section>

      <section id="armada" aria-labelledby="fleet-title" className="scroll-mt-6 border-y border-line bg-white">
        <div className={`${wrap} py-10 md:py-14`}>
          <SectionHeading id="fleet-title" tag="Bus pariwisata" title="Armada Kami"><p>Kenali unit Jetbus 5 dengan livery khas merah, putih, dan biru Malika.</p></SectionHeading>
          {featuredUnits.map(u => {
            const cover = photosOf(u.id, 'unit')[0]
            const c = classes.find(x => x.id === u.class_id)
            return <article key={u.id} className="mt-6 grid overflow-hidden rounded-2xl border border-line bg-cream md:grid-cols-[1.15fr_1fr]">
              {cover ? <Picture src={cover.url} alt={cover.caption || u.name} className="aspect-[1.94] w-full bg-[#e9eeff] object-contain p-2"/> : <div className="aspect-[1.94] w-full bg-[#e9eeff]"/>}
              <div className="flex flex-col items-start justify-center px-5 py-6 md:px-8">
                <h3 className="font-display text-2xl font-extrabold">{u.name}</h3>
                {c && <p className="mt-1 text-sm font-bold text-brand-blue">{c.name} · {c.seats_label}</p>}
                <p className="mt-2 text-base leading-relaxed text-muted">{u.description}</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button className={primary} onClick={() => plan(undefined, u.name)}>Minta Penawaran <Icon name="arrow" size={18}/></button>
                  <button className={outline} onClick={() => setUnitOpen(u)}>Foto & Spesifikasi</button>
                </div>
              </div>
            </article>
          })}
          <h3 className="mt-8 font-display text-xl font-extrabold">Golongan Armada</h3>
          <p className="mt-1 text-sm text-muted">Pilih golongan untuk melihat unit bus, foto spesifikasi, dan fasilitasnya.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map(c => {
              const list = units.filter(u => u.class_id === c.id)
              const cover = coverOf(data, list[0])
              return <a key={c.id} href={`/armada/${slugify(c.name)}`} onClick={navClick} className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white hover:border-brand-blue">
                {cover ? <Picture src={cover.url} alt="" loading="lazy" className={`aspect-[1.9] w-full bg-[#e9eeff] ${cover.kind === 'unit' ? 'object-contain p-3' : 'object-cover'}`}/> : <div className="grid aspect-[1.9] w-full place-items-center bg-[#e9eeff] text-brand-blue"><Icon name="bus" size={40}/></div>}
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="font-display text-lg font-extrabold">{c.name}</h3>
                  <p className="mt-1 text-sm font-bold text-brand-blue">{c.seats_label}</p>
                  <p className="mt-2 flex-1 text-sm text-muted">{c.note}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-extrabold text-brand-blue group-hover:underline">{list.length ? `Lihat ${list.length} unit` : 'Lihat detail'} <Icon name="arrow" size={16}/></span>
                </div>
              </a>
            })}
          </div>
          <details className="mt-5 rounded-xl border border-line bg-cream px-4">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-extrabold">Nama-Nama Bus Malika Wisata</summary>
            <ol className="list-decimal space-y-1 pb-4 pl-5 text-sm text-muted sm:columns-2">{busNames.map(name => <li key={name} className="break-inside-avoid">{name}</li>)}</ol>
          </details>
        </div>
      </section>

      <section id="fasilitas" aria-labelledby="facilities-title" className={`${wrap} scroll-mt-6 py-10 md:py-14`}>
        <SectionHeading id="facilities-title" tag="Kenyamanan perjalanan" title="Fasilitas Bus"><p>Fasilitas berikut tercantum di brosur Malika. Konfirmasikan kelengkapan unit yang dipilih saat memesan.</p></SectionHeading>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {facilities.map(({ icon, title, detail }) => <article key={title} className="rounded-2xl border border-line bg-white p-5"><span className="grid size-11 place-items-center rounded-xl bg-cream text-brand-blue"><Icon name={icon}/></span><h3 className="mt-3 font-display text-xl font-extrabold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{detail}</p></article>)}
        </div>
        <details className="mt-5 rounded-xl border border-line bg-white px-4">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-extrabold">Pelayanan Kru Selama Perjalanan</summary>
          <p className="text-sm leading-relaxed text-muted">Kernet membantu menata barang di bagasi, memeriksa kesiapan dan menjaga kebersihan kendaraan, memberi aba-aba saat parkir atau melewati jalur sempit, serta membantu mengoperasikan hiburan di kabin.</p>
          <a href={`${official}/tugas`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-brand-blue hover:underline">Baca tugas kru <Icon name="diagonal" size={16}/></a>
        </details>
        <div className="mt-8 rounded-2xl bg-ink p-5 text-white sm:p-7">
          <h3 className="font-display text-2xl font-extrabold tracking-tight">Mengapa Memilih Malika?</h3>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(({ icon, title, detail }) => <div key={title} className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand-blue"><Icon name={icon} size={18}/></span><div><h4 className="text-sm font-extrabold">{title}</h4><p className="mt-1 text-sm text-[#e1e9ff]">{detail}</p></div></div>)}
          </div>
        </div>
      </section>

      <section id="rencana" aria-labelledby="price-title" className={`${wrap} scroll-mt-6 pb-10 md:pb-14`}>
        <SectionHeading id="price-title" tag="Price List" title="Harga & Pemesanan"><p>Cek estimasi tarif per tujuan dan durasi, lalu kirim rencana perjalananmu lewat WhatsApp.</p></SectionHeading>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <button onClick={() => priceDialog.current?.showModal()} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5 text-left hover:border-brand-blue">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ecf0ff] text-brand-blue"><Icon name="calendar" size={22}/></span>
            <span><b className="block font-display text-lg font-extrabold">Estimasi Harga</b><span className="mt-1 block text-sm text-muted">Lihat tarif per tujuan, durasi, dan jenis armada.</span></span>
          </button>
          <button onClick={() => plan()} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5 text-left hover:border-brand-blue">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ecf0ff] text-brand-blue"><Icon name="bus" size={22}/></span>
            <span><b className="block font-display text-lg font-extrabold">Rencanakan Perjalanan</b><span className="mt-1 block text-sm text-muted">Isi tujuan dan tanggal, kirim ke WhatsApp Malika.</span></span>
          </button>
          <a href={contact.whatsapp} target="_blank" rel="noreferrer" className="flex items-start gap-3 rounded-2xl bg-brand-red p-5 text-left text-white hover:bg-[#a8102a]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/20"><Icon name="chat" size={22}/></span>
            <span><b className="block font-display text-lg font-extrabold">Chat WhatsApp</b><span className="mt-1 block text-sm text-white/90">Tanya harga dan ketersediaan langsung ke admin.</span></span>
          </a>
        </div>
      </section>

      <div className={`${wrap} pb-12`}>
        <section id="galeri" aria-labelledby="gallery-title" className="scroll-mt-6 border-t border-line pt-10">
          <SectionHeading id="gallery-title" tag="Galeri" title="Foto Armada Malika"><p>Pilih foto untuk melihat bus lebih dekat.</p></SectionHeading>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {galleryPhotos.map((p, i) => <button key={p.id} className="group overflow-hidden rounded-2xl border border-line bg-white text-left hover:border-brand-blue" onClick={() => openPhoto(i)}><Picture src={p.url} alt="" loading="lazy" className={`aspect-[1.94] w-full bg-[#e9eeff] ${i === 0 ? 'object-contain p-4' : 'object-cover'}`}/><span className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 text-sm font-extrabold">{p.caption}<Icon name="diagonal" size={17}/></span></button>)}
          </div>
        </section>

        <section id="destinasi" className="scroll-mt-5 pt-10 sm:pt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="mb-2 flex items-center gap-2 text-xs font-extrabold tracking-[.17em] text-brand-blue"><span className="h-px w-5 bg-brand-red"/> INSPIRASI PERJALANAN</p>
              <h2 className="font-display text-[clamp(2rem,3.5vw,2.7rem)] leading-tight font-extrabold tracking-[-.055em]">Destinasi Favorit</h2>
              <p className="mt-1.5 text-base text-muted">Temukan inspirasi untuk perjalanan rombongan berikutnya.</p></div>
            {otherDestinations.length > 0 && <button className={outline} aria-expanded={showAll} aria-controls="destination-options" onClick={() => setShowAll(!showAll)}>{showAll ? 'Tutup pilihan' : 'Lihat destinasi lainnya'}<Icon name={showAll ? 'close' : 'arrow'} size={17}/></button>}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {cardDestinations.map(place => <button key={place.id} onClick={() => plan(place.name)} className="group relative isolate flex min-h-[175px] items-end overflow-hidden rounded-2xl bg-[#203447] p-4 text-left text-white sm:min-h-[210px] sm:p-5">
              <Picture src={place.image_url ?? ''} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_44%] transition-transform duration-300 group-hover:scale-105"/>
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071322] via-[#0b19264a] to-transparent"/>
              <span className="flex w-full items-end justify-between gap-2"><span><span className="block text-xs font-extrabold tracking-[.12em] text-white">{place.region_label}</span><b className="mt-0.5 block font-display text-2xl leading-tight tracking-tight">{place.name}</b><span className="mt-0.5 block text-sm font-semibold">{place.detail}</span></span><span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/50 bg-ink group-hover:bg-brand-red"><Icon name="diagonal" size={18}/></span></span>
            </button>)}
          </div>
          <div id="destination-options" hidden={!showAll} className="mt-4 rounded-2xl border border-line bg-white p-4"><p className="mb-2 font-bold">Tujuan lainnya</p><div className="flex flex-wrap gap-2">{otherDestinations.map(d => <button className={outline} key={d.id} onClick={() => plan(d.name)}><Icon name="pin" size={16}/>{d.name}</button>)}</div></div>
        </section>

        {articles.length > 0 && <section id="inspirasi" className="scroll-mt-5 pt-10 sm:pt-12">
          <SectionHeading id="inspirasi-title" tag="Inspirasi perjalanan" title="Artikel & Tips Perjalanan"><p>Cerita, panduan, dan ide rute untuk rombongan berikutnya.</p></SectionHeading>
          <ArticleCards items={articles.slice(0, 6)}/>
          {articles.length > 6 && <a href="/inspirasi" onClick={navClick} className={`${outline} mt-4`}>Lihat semua artikel <Icon name="arrow" size={17}/></a>}
        </section>}

      </div>
    </main>

    <footer id="kontak" className="scroll-mt-6 bg-ink py-10 text-white">
      <div className={`${wrap} grid gap-8 md:grid-cols-[1fr_.8fr_1fr]`}>
        <div><Brand light onHome={() => { navigate('beranda'); window.scrollTo({ top: 0 }) }}/><p className="mt-3 max-w-sm text-sm leading-relaxed text-[#dce4e9]">Sewa bus pariwisata untuk wisata, study tour, gathering, dan acara khusus.</p></div>
        <nav aria-label="Menu footer"><h2 className="font-display text-xl font-extrabold">Menu</h2><div className="mt-2 flex flex-wrap gap-x-4">{menu.map(({ label, id }) => <a key={id} href={`#${id}`} onClick={() => navigate(id)} className="inline-flex min-h-11 items-center text-sm font-bold hover:underline">{label}</a>)}</div></nav>
        <div>
          <h2 className="font-display text-xl font-extrabold">Hubungi Kami</h2>
          <div className="mt-2 flex flex-wrap gap-x-4"><a href={`tel:${contact.tel}`} className="inline-flex min-h-11 items-center text-sm font-bold hover:underline">{contact.phone}</a><a href={`mailto:${contact.email}`} className="inline-flex min-h-11 items-center break-all text-sm font-bold hover:underline">{contact.email}</a></div>
          <p className="mt-2 text-sm leading-relaxed text-[#dce4e9]"><strong>Garasi Malika Transportation:</strong> {contact.garage}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#dce4e9]"><strong>Alamat kunjungan (halaman Kontak):</strong> {contact.office}</p>
          <h3 className="mt-4 text-sm font-extrabold">Jam Buka & Janji Temu</h3>
          <dl className="mt-1 space-y-1 text-sm text-[#dce4e9]">{contact.hours.map(([day, hours]) => <div key={day} className="flex justify-between gap-2"><dt>{day}</dt><dd>{hours}</dd></div>)}</dl>
          <div className="mt-4 flex flex-wrap gap-2"><a className={primary} href={contact.whatsapp} target="_blank" rel="noreferrer"><Icon name="chat" size={18}/> WhatsApp</a><a href={contact.maps} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/50 px-3 text-sm font-bold"><Icon name="pin" size={17}/> Lokasi Garasi</a></div>
          <div className="mt-2 flex flex-wrap gap-x-4">{contact.socials.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-bold hover:underline">{label}</a>)}</div>
        </div>
        <p className="border-t border-white/20 pt-3 text-sm text-[#dce4e9] md:col-span-3">© {new Date().getFullYear()} Malika Trans Utama. <a href={official} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold underline">garasibusmalika.com</a></p>
      </div>
    </footer>

    <nav aria-label="Navigasi seluler" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white px-1 pt-1 pb-[max(4px,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_#17263812] lg:hidden">
      {menu.slice(0, 5).map(({ label, icon, id }) => <a key={id} href={`#${id}`} onClick={() => navigate(id)} aria-current={view === id ? 'location' : undefined} className={`mx-0.5 flex min-h-[55px] flex-col items-center justify-center gap-1 rounded-xl text-center text-sm leading-tight font-bold ${view === id ? 'bg-[#ecf0ff] text-brand-blue' : 'text-muted'}`}><Icon name={icon} size={19}/>{label}</a>)}
    </nav>

    <dialog ref={photoDialog} aria-labelledby="photo-title" className="fixed inset-0 m-auto max-h-[88dvh] w-[calc(100%-2rem)] max-w-3xl overflow-auto rounded-2xl bg-white p-4 text-ink backdrop:bg-[#0b1725bb]" onClick={e => { if (e.target === e.currentTarget) photoDialog.current?.close() }}>
      <div className="mb-3 flex items-center justify-between gap-3"><h2 id="photo-title" className="font-display text-lg font-extrabold">{galleryPhotos[photo]?.caption}</h2><button className={`${outline} !px-3`} aria-label="Tutup foto" onClick={() => photoDialog.current?.close()}><Icon name="close"/></button></div>
      {galleryPhotos[photo] && <Picture key={galleryPhotos[photo].id} src={galleryPhotos[photo].url} alt={galleryPhotos[photo].caption} className="max-h-[65dvh] w-full rounded-xl bg-cream object-contain"/>}
    </dialog>

    {unitOpen && <UnitModal key={unitOpen.id} unit={unitOpen} data={data} onClose={() => setUnitOpen(null)} onOrder={() => { const n = unitOpen.name; setUnitOpen(null); plan(undefined, n) }}/>}

    <dialog ref={priceDialog} aria-labelledby="price-dialog-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-auto rounded-[22px] bg-white p-4 text-ink backdrop:bg-[#0b1725bb] sm:p-6" onClick={e => { if (e.target === e.currentTarget) priceDialog.current?.close() }}>
      <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-extrabold tracking-[.14em] text-brand-blue">PRICE LIST</p><h2 id="price-dialog-title" className="mt-1 font-display text-2xl font-extrabold">Estimasi Harga Sewa Bus</h2></div><button type="button" className={`${outline} !px-3`} aria-label="Tutup" onClick={() => priceDialog.current?.close()}><Icon name="close"/></button></div>
      <p className="mt-2 text-sm text-muted">{settings.rates_intro}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-bold">Jenis Armada<select className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-cream px-2 text-sm" value={rateType} onChange={e => setRateType(Number(e.target.value))}>{pricedClasses.map((c, i) => <option key={c.id} value={i}>{c.name} · {c.seats_label}</option>)}</select></label>
        <label className="text-sm font-bold">Durasi Sewa<select className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-cream px-2 text-sm" value={rateGroup} onChange={e => setRateGroup(Number(e.target.value))}>{groupTitles.map((t, i) => <option key={t} value={i}>{t}</option>)}</select></label>
      </div>
      <table className="mt-4 w-full table-fixed text-left text-sm">
        <caption className="sr-only">{settings.rates_label}: {cls?.name}, {groupTitle}</caption>
        <thead className="bg-cream"><tr><th scope="col" className="p-2 sm:p-3">Tujuan & durasi</th><th scope="col" className="w-[110px] p-2 text-right sm:w-[160px] sm:p-3">{settings.rates_label}</th></tr></thead>
        <tbody>{visibleRoutes.map(r => {
          const price = cls ? priceOf(data, r.id, cls.id) : undefined
          return <tr key={r.id} className="border-b border-line"><th scope="row" className="p-2 font-semibold sm:p-3">{r.route}<span className="block font-normal text-muted">{r.duration}</span></th><td className="p-2 text-right font-extrabold text-brand-blue sm:p-3">{price ? rupiah(price) : 'Hubungi kami'}</td></tr>
        })}</tbody>
      </table>
      <details className="mt-3 text-sm text-muted">
        <summary className="min-h-11 cursor-pointer py-3 font-extrabold text-ink">Ketentuan sewa</summary>
        <ul className="list-disc space-y-1 pl-5">{termLines.map((t, i) => <li key={i}>{t}</li>)}</ul>
      </details>
      <div className="mt-3 flex flex-wrap gap-2"><a href={contact.whatsapp} target="_blank" rel="noreferrer" className={primary}><Icon name="chat" size={18}/> Cek Harga Terbaru</a><button className={outline} onClick={() => plan()}>Rencanakan Perjalanan <Icon name="arrow" size={17}/></button></div>
    </dialog>

    <dialog ref={planDialog} aria-labelledby="plan-title" className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-auto rounded-[22px] bg-white p-4 text-ink backdrop:bg-[#0b1725bb] sm:p-6" onClick={e => { if (e.target === e.currentTarget) planDialog.current?.close() }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ecf0ff] text-brand-blue"><Icon name="bus" size={21}/></span>
          <div><h2 id="plan-title" className="font-display text-xl font-extrabold leading-tight tracking-tight">{sent ? 'Lanjut ke WhatsApp' : 'Rencanakan Perjalanan'}</h2><p className="mt-0.5 text-sm text-muted">{sent ? 'Kirim pesannya ke admin Malika.' : 'Isi detail, lalu kirim lewat WhatsApp.'}</p></div>
        </div>
        <button type="button" className={`${outline} !px-3`} aria-label="Tutup" onClick={() => planDialog.current?.close()}><Icon name="close"/></button>
      </div>
      {sent ? <div className="mt-4">
        <textarea aria-label="Teks permintaan penawaran" readOnly value={message} rows={7} className="w-full resize-y rounded-xl border border-line bg-cream p-4 text-sm"/>
        <p className="mt-3 text-sm text-muted">{saved ? 'Permintaanmu sudah tercatat di sistem Malika. ' : ''}Jika WhatsApp belum terbuka, tekan tombol di bawah lalu kirim pesannya. Pesanan resmi setelah dikonfirmasi tim Malika.</p>
        <div className="mt-4 flex flex-wrap gap-2"><a className={primary} href={waUrl} target="_blank" rel="noreferrer"><Icon name="chat" size={18}/> Buka WhatsApp</a><button className={outline} onClick={copyQuote}>Salin Ringkasan</button><button className={outline} onClick={() => setSent(false)}>Ubah Data</button></div>
        <p role="status" className="mt-2 text-sm font-bold text-brand-blue">{copyStatus}</p>
      </div> : <form onSubmit={submit} className="mt-4">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Field name="Nama (opsional)" icon="users"><input value={name} onChange={e => setName(e.target.value)} className={input} placeholder="Nama Anda" maxLength={100} autoComplete="name"/></Field>
          <Field name="Penumpang" icon="users"><input className={input} type="number" min="1" max="500" value={passengers} onChange={e => setPassengers(e.target.value)} required/></Field>
          <Field name="Lokasi Jemput" icon="start"><input ref={pickup} value={from} onChange={e => setFrom(e.target.value)} className={input} placeholder="Kota asal" required/></Field>
          <Field name="Tujuan" icon="pin"><input ref={destination} value={to} onChange={e => setTo(e.target.value)} className={input} placeholder="Masukkan tujuan" required/></Field>
          <Field name="Tanggal Berangkat" icon="calendar"><input className={`${input} cursor-pointer`} type="date" min={today()} value={date} onChange={e => setDate(e.target.value)} required/></Field>
          <Field name="Pilihan Armada" icon="bus"><select className={input} value={vehicle} onChange={e => setVehicle(e.target.value)}><option value="">Mohon rekomendasi</option>{classes.map(c => <option key={`c${c.id}`}>{c.name}</option>)}{units.map(u => <option key={`u${u.id}`}>{u.name}</option>)}</select></Field>
          <input tabIndex={-1} aria-hidden="true" autoComplete="off" name="website_url" value={trap} onChange={e => setTrap(e.target.value)} className="absolute -left-[9999px] size-px opacity-0"/>
        </div>
        {error && <p role="alert" className="mt-3 text-sm font-bold text-red-800">{error}</p>}
        <button className={`${primary} mt-4 w-full`}><Icon name="chat" size={18}/> Kirim via WhatsApp</button>
        <p className="mt-2 text-center text-sm text-muted">Data perjalananmu juga tercatat agar tim Malika bisa menindaklanjuti.</p>
      </form>}
    </dialog>

    <Cs data={data} lift onPrice={() => priceDialog.current?.showModal()} onPlan={() => plan()}/>
  </div>
}

function UnitModal({ unit, data, onClose, onOrder }: { unit: Unit; data: SiteData; onClose: () => void; onOrder: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} aria-label="Detail unit armada" onClose={onClose} className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-auto rounded-2xl bg-white p-4 text-ink backdrop:bg-[#0b1725bb] sm:p-6" onClick={e => { if (e.target === e.currentTarget) ref.current?.close() }}>
    <UnitDetail unit={unit} data={data} onClose={() => ref.current?.close()} onOrder={onOrder}/>
  </dialog>
}

function coverOf(data: SiteData, unit?: Unit) {
  if (!unit) return undefined
  const own = data.photos.filter(p => p.unit_id === unit.id)
  return own.find(p => p.kind === 'unit') ?? own.find(p => p.kind === 'spec')
}

function UnitDetail({ unit, data, onClose, onOrder }: { unit: Unit; data: SiteData; onClose: () => void; onOrder: () => void }) {
  const c = data.classes.find(x => x.id === unit.class_id)
  const unitPhotos = data.photos.filter(p => p.unit_id === unit.id && p.kind === 'unit')
  const specPhotos = data.photos.filter(p => p.unit_id === unit.id && p.kind === 'spec')
  const features = (unit.features ?? []).filter(k => FEATURES.some(f => f.key === k))
  const ask = `Halo Malika Trans Utama, saya tertarik dengan unit ${unit.name}${unit.seats ? ` (${unit.seats} kursi)` : ''}. Mohon info ketersediaan dan harganya.`
  return <div>
    <div className="flex items-start justify-between gap-3">
      <div><h2 className="font-display text-2xl font-extrabold">{unit.name}</h2><p className="mt-1 text-sm font-bold text-brand-blue">{[c?.name, unit.seats ? `${unit.seats} kursi` : c?.seats_label].filter(Boolean).join(' · ')}</p></div>
      <button type="button" className={`${outline} !px-3`} aria-label="Tutup" onClick={onClose}><Icon name="close"/></button>
    </div>
    {features.length > 0 && <ul className="mt-3 flex flex-wrap gap-2" aria-label="Fasilitas unit">{features.map(k => <li key={k} className="inline-flex items-center gap-1.5 rounded-full bg-[#ecf0ff] px-3 py-1 text-sm font-bold text-brand-blue"><Icon name="shield" size={15}/>{featureLabel(k)}</li>)}</ul>}
    {unit.description && <p className="mt-3 text-base leading-relaxed text-muted">{unit.description}</p>}
    {unitPhotos.length > 0 && <div className="mt-4 grid gap-3 sm:grid-cols-2">{unitPhotos.map(p => <figure key={p.id}><Picture src={p.url} alt={p.caption || unit.name} loading="lazy" className="aspect-[1.6] w-full rounded-xl bg-[#e9eeff] object-contain p-2"/>{p.caption && <figcaption className="mt-1 text-sm text-muted">{p.caption}</figcaption>}</figure>)}</div>}
    {(unit.specs.trim() || specPhotos.length > 0) && <div className="mt-5">
      <h3 className="font-display text-lg font-extrabold">Spesifikasi</h3>
      {unit.specs.trim() && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{unit.specs}</p>}
      {specPhotos.length > 0 && <div className="mt-3 grid gap-3 sm:grid-cols-2">{specPhotos.map(p => <figure key={p.id}><Picture src={p.url} alt={p.caption || 'Foto spesifikasi'} loading="lazy" className="w-full rounded-xl bg-cream object-contain"/>{p.caption && <figcaption className="mt-1 text-sm text-muted">{p.caption}</figcaption>}</figure>)}</div>}
    </div>}
    <div className="mt-5 rounded-xl bg-cream p-4">
      <h3 className="font-display text-lg font-extrabold">Hubungi Admin</h3>
      <p className="mt-1 text-sm text-muted">Tanya ketersediaan dan harga unit ini.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className={primary} href={`${contact.whatsapp}?text=${encodeURIComponent(ask)}`} target="_blank" rel="noreferrer"><Icon name="chat" size={18}/> WhatsApp Admin</a>
        <a className={outline} href={`tel:${contact.tel}`}>Telepon {contact.phone}</a>
        <button className={outline} onClick={onOrder}>Rencanakan Perjalanan <Icon name="arrow" size={17}/></button>
      </div>
    </div>
  </div>
}

function ClassPage({ slug, data }: { slug: string; data: SiteData }) {
  const c = data.classes.find(x => slugify(x.name) === slug) ?? data.classes.find(x => String(x.id) === slug)
  const id = c?.id ?? 0
  const [open, setOpen] = useState<Unit | null>(null)
  useEffect(() => { window.scrollTo({ top: 0 }) }, [id])
  useEffect(() => {
    if (!c) return
    const first = data.units.find(u => u.class_id === c.id)
    applyMeta({ title: `Sewa Bus ${c.name} (${c.seats_label}) | Malika Trans Utama`, description: `Sewa bus ${c.name} ${c.seats_label} dari Malika Trans Utama. ${c.note}`.trim().slice(0, 190), path: `/armada/${slugify(c.name)}`, image: coverOf(data, first)?.url })
    return () => applyMeta({ path: '/' })
  }, [c?.id, data.units.length])
  if (!c) return <PageShell data={data}><div className="py-10 text-center"><h1 className="font-display text-2xl font-extrabold">Golongan tidak ditemukan</h1><a href="/#armada" onClick={navClick} className={`${outline} mt-4`}>Kembali ke armada</a></div></PageShell>
  const list = data.units.filter(u => u.class_id === c.id)
  return <PageShell data={data}>
    <a href="/#armada" onClick={navClick} className="text-sm font-bold text-brand-blue hover:underline">← Semua golongan</a>
    <div className="mt-3"><SectionHeading id="class-title" tag="Golongan armada" title={c.name}><p><b className="text-brand-blue">{c.seats_label}</b>{c.note ? ` · ${c.note}` : ''}</p></SectionHeading></div>
    {list.length === 0 ? <div className="mt-6 rounded-2xl border border-line bg-white p-6"><p className="text-muted">Unit golongan ini belum ditampilkan. Hubungi admin untuk info ketersediaan.</p><a href={`${contact.whatsapp}?text=${encodeURIComponent(`Halo Malika Trans Utama, saya ingin info armada ${c.name}.`)}`} target="_blank" rel="noreferrer" className={`${primary} mt-4`}><Icon name="chat" size={18}/> WhatsApp Admin</a></div> :
    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map(u => {
        const cover = coverOf(data, u)
        const features = (u.features ?? []).filter(k => FEATURES.some(f => f.key === k))
        return <button key={u.id} onClick={() => setOpen(u)} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white text-left hover:border-brand-blue">
          {cover ? <Picture src={cover.url} alt={cover.caption || u.name} loading="lazy" className={`aspect-[1.6] w-full bg-[#e9eeff] ${cover.kind === 'unit' ? 'object-contain p-3' : 'object-cover'}`}/> : <div className="grid aspect-[1.6] w-full place-items-center bg-[#e9eeff] text-brand-blue"><Icon name="bus" size={44}/></div>}
          <div className="flex flex-1 flex-col p-4">
            <h3 className="font-display text-lg font-extrabold">{u.name}</h3>
            <p className="mt-0.5 text-sm font-bold text-brand-blue">{u.seats ? `${u.seats} kursi` : c.seats_label}</p>
            {features.length > 0 && <p className="mt-2 text-sm text-muted">{features.map(featureLabel).join(' · ')}</p>}
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-extrabold text-brand-blue group-hover:underline">Foto & spesifikasi <Icon name="arrow" size={16}/></span>
          </div>
        </button>
      })}
    </div>}
    {open && <UnitModal key={open.id} unit={open} data={data} onClose={() => setOpen(null)} onOrder={() => { const n = open.name; setOpen(null); startPlan('', `armada:${n}`, n) }}/>}
  </PageShell>
}

function ArticleCards({ items }: { items: SiteData['articles'] }) {
  return <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {items.map(a => <a key={a.id} href={`/inspirasi/${a.slug}`} onClick={navClick} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white hover:border-brand-blue">
      {a.cover_url ? <Picture src={a.cover_url} alt="" loading="lazy" className="aspect-[1.7] w-full object-cover"/> : <div className="aspect-[1.7] w-full bg-[#e9eeff]"/>}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg leading-snug font-extrabold">{a.title}</h3>
        {a.excerpt && <p className="mt-2 line-clamp-3 flex-1 text-sm text-muted">{a.excerpt}</p>}
        <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-extrabold text-brand-blue group-hover:underline">Baca selengkapnya <Icon name="arrow" size={16}/></span>
      </div>
    </a>)}
  </div>
}

function PageShell({ children, data }: { children: ReactNode; data: SiteData }) {
  const home = () => go('/')
  return <div className="min-h-screen bg-cream text-ink">
    <header className="bg-white"><div className={`${wrap} flex h-[70px] items-center justify-between gap-4`}>
      <Brand onHome={home}/>
      <div className="flex items-center gap-2"><a href="/" onClick={navClick} className={`${outline} hidden sm:inline-flex`}>Beranda</a><a href={contact.whatsapp} target="_blank" rel="noreferrer" className={`${primary} !px-3 md:!px-4`}><Icon name="chat" size={18}/> WhatsApp</a></div>
    </div></header>
    <main className={`${wrap} py-8 md:py-12`}>{children}</main>
    <footer className="bg-ink py-8 text-white"><div className={`${wrap} text-sm text-[#dce4e9]`}>© {new Date().getFullYear()} Malika Trans Utama · {contact.phone} · <a href="/#kontak" onClick={navClick} className="font-bold underline">Kontak</a></div></footer>
    <Cs data={data} onPrice={() => go('/#rencana')} onPlan={() => startPlan('', 'cs-chat')}/>
  </div>
}

function ArticleView({ slug, data }: { slug: string; data: SiteData }) {
  const [article, setArticle] = useState<Article | null | undefined>(undefined)
  useEffect(() => {
    let off = false
    setArticle(undefined)
    fetchArticle(slug).then(a => { if (!off) setArticle(a) }, () => { if (!off) setArticle(null) })
    return () => { off = true }
  }, [slug])
  useEffect(() => {
    if (!article) return
    applyMeta({ title: `${article.title} | Malika Trans Utama`, description: article.excerpt || article.title, path: `/inspirasi/${article.slug}`, image: article.cover_url ?? undefined })
    return () => applyMeta({ path: '/' })
  }, [article])
  if (article === undefined) return <p className="py-10 text-center text-muted">Memuat artikel…</p>
  if (article === null) return <div className="py-10 text-center"><h1 className="font-display text-2xl font-extrabold">Artikel tidak ditemukan</h1><a href="/inspirasi" onClick={navClick} className={`${outline} mt-4`}>Lihat semua artikel</a></div>
  const place = data.destinations.find(d => d.id === article.destination_id)?.name ?? ''
  const others = data.articles.filter(a => a.slug !== slug).slice(0, 3)
  return <article className="mx-auto max-w-3xl">
    <a href="/inspirasi" onClick={navClick} className="text-sm font-bold text-brand-blue hover:underline">← Semua artikel</a>
    <h1 className="mt-3 font-display text-[clamp(2rem,4.5vw,3rem)] leading-tight font-extrabold tracking-[-.05em]">{article.title}</h1>
    {article.published_at && <p className="mt-2 text-sm text-muted">{new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(article.published_at))}</p>}
    {article.cover_url && <Picture src={article.cover_url} alt={article.title} loading="eager" className="mt-5 aspect-[1.8] w-full rounded-2xl object-cover"/>}
    <div className="mt-4"><Markdown source={article.content}/></div>
    <div className="mt-8 rounded-2xl bg-ink p-5 text-white sm:p-7">
      <h2 className="font-display text-2xl font-extrabold tracking-tight">{place ? `Tertarik ke ${place}?` : 'Tertarik dengan perjalanan ini?'}</h2>
      <p className="mt-2 text-[#e1e9ff]">Isi tanggal dan jumlah rombongan, tim Malika akan menghubungi untuk penawaran bus yang sesuai.</p>
      <button className={`${primary} mt-4`} onClick={() => startPlan(place, `artikel:${article.slug}`)}>Pesan Bus untuk Perjalanan Ini <Icon name="arrow" size={18}/></button>
    </div>
    {others.length > 0 && <section className="mt-10"><h2 className="font-display text-xl font-extrabold">Artikel lainnya</h2><ArticleCards items={others}/></section>}
  </article>
}

function InspirationPages({ path, data }: { path: string; data: SiteData }) {
  const slug = decodeURIComponent(path.replace(/^\/inspirasi\/?/, '').replace(/\/$/, ''))
  useEffect(() => { if (!slug) applyMeta({ title: 'Artikel & Tips Perjalanan Rombongan | Malika Trans Utama', description: 'Cerita, panduan, dan ide rute wisata untuk rombongan: tujuan, tips, dan rekomendasi bus dari Malika Trans Utama.', path: '/inspirasi' }) }, [slug])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [slug])
  return <PageShell data={data}>{slug ? <ArticleView slug={slug} data={data}/> : <>
    <SectionHeading id="semua-artikel" tag="Inspirasi perjalanan" title="Artikel & Tips Perjalanan"><p>Cerita, panduan, dan ide rute untuk rombongan Anda.</p></SectionHeading>
    {data.articles.length ? <ArticleCards items={data.articles}/> : <p className="mt-6 text-muted">Belum ada artikel.</p>}
  </>}</PageShell>
}

// Tautan lama berbasis # diarahkan ke alamat biasa.
function legacyRedirect() {
  const m = /^#\/(inspirasi|armada)(\/[^?#]*)?$/.exec(window.location.hash)
  if (m && window.location.pathname === '/') {
    window.history.replaceState(null, '', `/${m[1]}${m[2] ?? ''}`)
    window.dispatchEvent(new Event('mtu-nav'))
  }
}
legacyRedirect()

export default function App() {
  const hash = useHash()
  const path = usePath().replace(/\/index\.html$/, '').replace(/(.)\/$/, '$1')
  const data = useSiteData()
  const admin = hash.startsWith('#/admin')
  useEffect(() => { legacyRedirect() }, [hash])
  useEffect(() => { if (!admin) trackView(path) }, [admin, path])
  if (admin) return <Suspense fallback={<p className="p-8 text-center">Memuat dashboard…</p>}><Admin/></Suspense>
  if (path === '/inspirasi' || path.startsWith('/inspirasi/')) return <InspirationPages path={path} data={data}/>
  if (path.startsWith('/armada/')) return <ClassPage slug={decodeURIComponent(path.slice(8).replace(/\/$/, ''))} data={data}/>
  return <Home data={data}/>
}
