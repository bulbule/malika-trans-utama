import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { busNames, contact, fleet, official, rateGroups, rateTypes } from './malika'

const glyphs = {
  bus: <><rect x="4" y="3" width="16" height="16" rx="4"/><path d="M4 11h16M8 3v8m8-8v8M7 19v2m10-2v2M8 15h.01m8 0h.01"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  diagonal: <path d="M6 18 18 6M8 6h10v10"/>,
  pin: <><path d="M20 10c0 5-8 10-8 10s-8-5-8-10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  start: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-4"/><circle cx="9.5" cy="7" r="4"/><path d="M16 3.2a4 4 0 0 1 0 7.6"/></>,
  shield: <><path d="m12 22-2-1c-4-2-6-5-6-9V5l8-3 8 3v7c0 4-2 7-6 9Z"/><path d="m9 12 2 2 4-4"/></>,
  seat: <><path d="M8 3h3a2 2 0 0 1 2 2v8h5a2 2 0 0 1 0 4H9l-3-11a2 2 0 0 1 2-3ZM7 21h12"/></>,
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.4 8.4 0 0 1 12.5 3H13a8.4 8.4 0 0 1 8 8v.5ZM8 12h.01m4 0h.01m4 0h.01"/>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>,
  home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  chevron: <path d="m6 9 6 6 6-6"/>,
}
type Glyph = keyof typeof glyphs
function Icon({ name, size = 20 }: { name: Glyph; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{glyphs[name]}</svg>
}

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
  { label: 'Hubungi Kami', id: 'kontak', icon: 'chat' },
] as const
const facilities = [
  { icon: 'seat', title: 'Kenyamanan Kabin', detail: 'AC, reclining seat, pengisi daya HP, dan dispenser.' },
  { icon: 'star', title: 'Hiburan Kabin', detail: 'LCD TV dan karaoke, sesuai unit yang digunakan.' },
  { icon: 'bus', title: 'Fasilitas per Unit', detail: 'Toilet dan area merokok tersedia pada konfigurasi Big Bus tertentu.' },
] as const
const gallery = [
  { image: 'malika-bus', label: 'Tampak depan dan samping Jetbus 5' },
  { image: 'malika-fleet', label: 'Jetbus 5 dengan livery Malika Wisata' },
  { image: 'malika-ali', label: 'Bus Ali Bin Abi Thalib' },
  { image: 'malika-hamzah', label: 'Bus Hamzah Bin Abdul Muthalib' },
  { image: 'malika-pool', label: 'Armada Malika Wisata — foto dari halaman Layanan' },
] as const
const places = [
  { name: 'Yogyakarta', label: 'DI YOGYAKARTA', image: 'yogyakarta', detail: 'Candi, budaya & kuliner' },
  { name: 'Solo', label: 'JAWA TENGAH', image: 'solo', detail: 'Keraton & pesona Jawa' },
  { name: 'Jakarta', label: 'DKI JAKARTA', image: 'jakarta', detail: 'Wisata kota & acara bisnis' },
]
const benefits = [
  { icon: 'bus', title: 'Jetbus 5', detail: 'Armada Malika Wisata' },
  { icon: 'users', title: 'Sewa Rombongan', detail: 'Wisata, study tour, dan gathering' },
  { icon: 'pin', title: 'Rute Pilihanmu', detail: 'Tentukan titik jemput dan tujuan' },
  { icon: 'calendar', title: 'Jadwal Fleksibel', detail: 'Rencanakan tanggal berangkat' },
] as const
const wrap = 'mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12'
const outline = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm font-bold hover:bg-cream'
const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-red px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#a8102a]'

function Brand({ light = false, onHome }: { light?: boolean; onHome: () => void }) {
  return <button onClick={onHome} aria-label="Malika Trans Utama, Home" className={`inline-flex min-h-11 items-center gap-2.5 text-left ${light ? 'text-white' : 'text-ink'}`}>
    <Picture src="malika-logo" alt="" fallback="MTU" className="size-[46px] rounded-lg bg-white object-contain p-0.5"/>
    <span className="flex flex-col"><b className="font-display text-[24px] leading-none font-extrabold tracking-[-.06em]">Malika<span className={light ? 'text-[#ff9bad]' : 'text-brand-red'}>.</span></b><span className={`mt-1 text-xs font-extrabold leading-none tracking-[.12em] ${light ? 'text-white' : 'text-brand-blue'}`}>TRANS UTAMA</span></span>
  </button>
}

function Picture({ src, alt, className, fallback = 'Gambar tidak tersedia' }: { src: string; alt: string; className: string; fallback?: string }) {
  const [failed, setFailed] = useState(false)
  return failed ? <div className={`${className} grid place-items-center bg-[#203447] p-4 pt-6 text-center text-sm text-white`}><span>{fallback}</span></div> : <img className={className} src={`/images/${src}.webp`} alt={alt} onError={() => setFailed(true)}/>
}

function SectionHeading({ id, tag, title, children }: { id: string; tag: string; title: string; children?: ReactNode }) {
  return <div>
    <p className="mb-2 flex items-center gap-2 text-xs font-extrabold tracking-[.17em] uppercase text-brand-blue"><span className="h-px w-5 bg-brand-red"/>{tag}</p>
    <h2 id={id} className="font-display text-[clamp(2rem,3.5vw,3rem)] leading-tight font-extrabold tracking-[-.055em]">{title}</h2>
    {children && <div className="mt-3 max-w-2xl space-y-3 text-base leading-relaxed text-muted">{children}</div>}
  </div>
}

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

export default function App() {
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
  const dialog = useRef<HTMLDialogElement>(null)
  const photoDialog = useRef<HTMLDialogElement>(null)
  const destination = useRef<HTMLInputElement>(null)
  const pickup = useRef<HTMLInputElement>(null)
  const count = Number(passengers)
  const slide = slides[active]
  const dateText = date ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(`${date}T12:00:00`)) : ''
  const message = `Halo Malika Trans Utama, saya ingin meminta penawaran sewa kendaraan.\nJemput: ${from.trim()}\nTujuan: ${to.trim()}\nBerangkat: ${dateText}\nRombongan: ${count} orang\nArmada: ${vehicle || 'Mohon rekomendasi'}`
  const plan = (place?: string, requestedVehicle?: string) => {
    if (place) setTo(place)
    if (requestedVehicle) setVehicle(requestedVehicle)
    setError('')
    setView('rencana')
    ;(place ? destination : pickup).current?.focus({ preventScroll: true })
    document.getElementById('rencana')?.scrollIntoView({ block: 'center' })
  }
  const navigate = (id: string) => {
    setView(id)
    if (id === 'beranda') setActive(0)
  }
  const openPhoto = (index: number) => {
    setPhoto(index)
    photoDialog.current?.showModal()
  }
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
    dialog.current?.showModal()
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
                  <a className={primary} href={`#${menu[active === 0 ? 6 : active].id}`} onClick={() => navigate(menu[active === 0 ? 6 : active].id)}>{['Hubungi Kami', 'Lihat Profile', 'Lihat Armada', 'Lihat Fasilitas', 'Lihat Daftar Harga'][active]} <Icon name="arrow" size={18}/></a>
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
          <article className="mt-6 grid overflow-hidden rounded-2xl border border-line bg-cream md:grid-cols-[1.15fr_1fr]">
            <Picture src="malika-fleet" alt="Jetbus 5 Malika Wisata berlatar gedung kota" className="aspect-[1.94] w-full object-cover"/>
            <div className="flex flex-col items-start justify-center px-5 py-6 md:px-8">
              <h3 className="font-display text-2xl font-extrabold">Jetbus 5 · 59 Kursi</h3>
              <p className="mt-2 text-base leading-relaxed text-muted">Big Bus untuk perjalanan jarak jauh. Konfirmasi ketersediaan unit untuk tanggal perjalananmu.</p>
              <button className={`${primary} mt-5`} onClick={() => plan(undefined, 'Jetbus 5 · 59 kursi')}>Minta Penawaran Jetbus 5 <Icon name="arrow" size={18}/></button>
            </div>
          </article>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {fleet.map(({ name, capacity, note }) => <article key={name} className="flex flex-col items-start rounded-xl border border-line p-4"><h3 className="font-display text-lg font-extrabold">{name}</h3><p className="mt-1 text-sm font-bold text-brand-blue">{capacity}</p><p className="mt-2 flex-1 text-sm text-muted">{note}</p><button className={`${outline} mt-3`} onClick={() => plan(undefined, name)}>Pilih {name}</button></article>)}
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
        <SectionHeading id="price-title" tag="Price List" title="Daftar Harga Sewa Bus"><p>Referensi dari brosur resmi <strong>2024</strong>, bukan jaminan harga saat ini. Konfirmasi tarif, diskon, dan ketersediaan melalui hotline Malika.</p></SectionHeading>
        <div className="mt-5 rounded-2xl border border-line bg-white p-4 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold">Jenis Armada<select className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-cream px-2 text-sm" value={rateType} onChange={e => setRateType(Number(e.target.value))}>{rateTypes.map((type, i) => <option key={type} value={i}>{type}</option>)}</select></label>
            <label className="text-sm font-bold">Durasi Sewa<select className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-cream px-2 text-sm" value={rateGroup} onChange={e => setRateGroup(Number(e.target.value))}>{rateGroups.map(({ title }, i) => <option key={title} value={i}>{title}</option>)}</select></label>
          </div>
          <table className="mt-5 w-full table-fixed text-left text-sm">
            <caption className="sr-only">Tarif referensi 2024: {rateTypes[rateType]}, {rateGroups[rateGroup].title}</caption>
            <thead className="bg-cream"><tr><th scope="col" className="p-2 sm:p-3">Tujuan & durasi</th><th scope="col" className="w-[110px] p-2 text-right sm:w-[160px] sm:p-3">Tarif 2024</th></tr></thead>
            <tbody>{rateGroups[rateGroup].rows.map(([route, duration, rates]) => <tr key={`${route}-${duration}`} className="border-b border-line"><th scope="row" className="p-2 font-semibold sm:p-3">{route}<span className="block font-normal text-muted">{duration}</span></th><td className="p-2 text-right font-extrabold text-brand-blue sm:p-3">Rp{(rates[rateType] * 1000).toLocaleString('id-ID')}</td></tr>)}</tbody>
          </table>
          <details className="mt-3 text-sm text-muted">
            <summary className="min-h-11 cursor-pointer py-3 font-extrabold text-ink">Ketentuan dalam brosur 2024</summary>
            <ul className="list-disc space-y-1 pl-5"><li>Termasuk bahan bakar dan jasa pengemudi. Tambahan jam dikenai tarif lembur.</li><li>Belum termasuk tol, parkir, makan, tip kru, dan penyeberangan.</li><li>DP 30% saat reservasi, pelunasan paling lambat H-5. DP tidak dapat dikembalikan; perubahan tanggal dapat diajukan.</li><li>Konfirmasi kembali ketentuan dan rekening resmi ke hotline sebelum membayar.</li></ul>
          </details>
          <div className="mt-3 flex flex-wrap gap-2"><a href={contact.whatsapp} target="_blank" rel="noreferrer" className={primary}><Icon name="chat" size={18}/> Cek Harga Terbaru</a></div>
        </div>
        <form onSubmit={submit} className="mt-5 rounded-[21px] border border-line bg-white p-4 shadow-[0_14px_35px_-18px_#19253255] sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ecf0ff] text-brand-blue"><Icon name="bus" size={21}/></span>
            <div><h2 id="plan-title" className="font-display text-xl font-extrabold leading-tight tracking-tight">Rencanakan Perjalanan</h2><p className="mt-0.5 text-sm text-muted">Isi detail perjalanan untuk menyiapkan permintaan penawaran.</p></div>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <Field name="Lokasi Jemput" icon="start"><input ref={pickup} value={from} onChange={e => setFrom(e.target.value)} className={input} placeholder="Kota asal" required/></Field>
            <Field name="Tujuan" icon="pin"><input ref={destination} value={to} onChange={e => setTo(e.target.value)} className={input} placeholder="Masukkan tujuan" required/></Field>
            <Field name="Tanggal Berangkat" icon="calendar"><input className={`${input} cursor-pointer`} type="date" min={today()} value={date} onChange={e => setDate(e.target.value)} required/></Field>
            <Field name="Penumpang" icon="users"><input className={input} type="number" min="1" max="500" value={passengers} onChange={e => setPassengers(e.target.value)} required/></Field>
            <Field name="Pilihan Armada" icon="bus"><select className={input} value={vehicle} onChange={e => setVehicle(e.target.value)}><option value="">Mohon rekomendasi</option><option>Jetbus 5 · 59 kursi</option>{fleet.map(({ name }) => <option key={name}>{name}</option>)}</select></Field>
            <button className={`${primary} sm:col-span-2 lg:col-span-full lg:justify-self-end`}>Buat Permintaan <Icon name="arrow" size={18}/></button>
          </div>
          {error && <p role="alert" className="mt-3 text-sm font-bold text-red-800">{error}</p>}
        </form>
      </section>

      <div className={`${wrap} pb-12`}>
        <section id="galeri" aria-labelledby="gallery-title" className="scroll-mt-6 border-t border-line pt-10">
          <SectionHeading id="gallery-title" tag="Galeri" title="Foto Armada Malika"><p>Pilih foto untuk melihat bus lebih dekat.</p></SectionHeading>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {gallery.map(({ image, label }, i) => <button key={image} className="group overflow-hidden rounded-2xl border border-line bg-white text-left hover:border-brand-blue" onClick={() => openPhoto(i)}><Picture src={image} alt="" className={`aspect-[1.94] w-full bg-[#e9eeff] ${i === 0 ? 'object-contain p-4' : 'object-cover'}`}/><span className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 text-sm font-extrabold">{label}<Icon name="diagonal" size={17}/></span></button>)}
          </div>
        </section>

        <section id="destinasi" className="scroll-mt-5 pt-10 sm:pt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="mb-2 flex items-center gap-2 text-xs font-extrabold tracking-[.17em] text-brand-blue"><span className="h-px w-5 bg-brand-red"/> INSPIRASI PERJALANAN</p>
              <h2 className="font-display text-[clamp(2rem,3.5vw,2.7rem)] leading-tight font-extrabold tracking-[-.055em]">Destinasi Favorit</h2>
              <p className="mt-1.5 text-base text-muted">Temukan inspirasi untuk perjalanan rombongan berikutnya.</p></div>
            <button className={outline} aria-expanded={showAll} aria-controls="destination-options" onClick={() => setShowAll(!showAll)}>{showAll ? 'Tutup pilihan' : 'Lihat destinasi lainnya'}<Icon name={showAll ? 'close' : 'arrow'} size={17}/></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {places.map(place => <button key={place.name} onClick={() => plan(place.name)} className="group relative isolate flex min-h-[175px] items-end overflow-hidden rounded-2xl bg-[#203447] p-4 text-left text-white sm:min-h-[210px] sm:p-5">
              <Picture src={place.image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_44%] transition-transform duration-300 group-hover:scale-105"/>
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071322] via-[#0b19264a] to-transparent"/>
              <span className="flex w-full items-end justify-between gap-2"><span><span className="block text-xs font-extrabold tracking-[.12em] text-white">{place.label}</span><b className="mt-0.5 block font-display text-2xl leading-tight tracking-tight">{place.name}</b><span className="mt-0.5 block text-sm font-semibold">{place.detail}</span></span><span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/50 bg-ink group-hover:bg-brand-red"><Icon name="diagonal" size={18}/></span></span>
            </button>)}
          </div>
          <div id="destination-options" hidden={!showAll} className="mt-4 rounded-2xl border border-line bg-white p-4"><p className="mb-2 font-bold">Tujuan lainnya</p><div className="flex flex-wrap gap-2">{['Bandung', 'Bogor', 'Semarang', 'Surabaya', 'Malang'].map(city => <button className={outline} key={city} onClick={() => plan(city)}><Icon name="pin" size={16}/>{city}</button>)}</div></div>
        </section>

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
      <div className="mb-3 flex items-center justify-between gap-3"><h2 id="photo-title" className="font-display text-lg font-extrabold">{gallery[photo].label}</h2><button className={`${outline} !px-3`} aria-label="Tutup foto" onClick={() => photoDialog.current?.close()}><Icon name="close"/></button></div>
      <Picture key={gallery[photo].image} src={gallery[photo].image} alt={gallery[photo].label} className="max-h-[65dvh] w-full rounded-xl bg-cream object-contain"/>
    </dialog>

    <dialog ref={dialog} aria-labelledby="result-title" className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-[22px] border border-line bg-white p-5 text-ink shadow-2xl backdrop:bg-[#0b1725bb] sm:p-7" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-extrabold tracking-[.14em] text-brand-blue">RINGKASAN PERJALANAN</p><h2 id="result-title" className="mt-1 font-display text-2xl font-extrabold">Permintaan Penawaran</h2></div><button type="button" className={`${outline} !px-3`} aria-label="Tutup ringkasan" onClick={() => dialog.current?.close()}><Icon name="close"/></button></div>
      <textarea aria-label="Teks permintaan penawaran" readOnly value={message} rows={6} className="mt-4 w-full resize-y rounded-xl border border-line bg-cream p-4 text-sm"/>
      <p className="mt-3 text-sm text-muted">Lanjutkan ke WhatsApp dan kirim pesannya untuk meminta konfirmasi harga dan ketersediaan. Belum ada pesanan yang dibuat.</p>
      <div className="mt-4 flex flex-wrap gap-2"><a className={primary} href={`${contact.whatsapp}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"><Icon name="chat" size={18}/> Lanjut ke WhatsApp</a><button className={outline} onClick={copyQuote}>Salin Ringkasan</button></div>
      <p role="status" className="mt-2 text-sm font-bold text-brand-blue">{copyStatus}</p>
    </dialog>
  </div>
}
