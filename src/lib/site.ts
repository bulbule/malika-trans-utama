import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { rateGroups } from '../malika'

export type FleetClass = { id: number; name: string; seats_label: string; note: string; sort: number; is_active: boolean }
export type Unit = { id: number; class_id: number | null; name: string; description: string; specs: string; seats: number | null; features: string[]; is_featured: boolean; is_active: boolean; sort: number }
export const FEATURES = [
  { key: 'wc', label: 'Toilet (WC)' },
  { key: 'smoking', label: 'Smoking area' },
  { key: 'dispenser', label: 'Dispenser' },
  { key: 'tv', label: 'TV' },
  { key: 'karaoke', label: 'Karaoke' },
  { key: 'charger', label: 'Port charger' },
] as const
export const featureLabel = (key: string) => FEATURES.find(f => f.key === key)?.label ?? key
export type Photo = { id: number; unit_id: number | null; kind: 'unit' | 'spec' | 'general'; url: string; storage_path: string | null; caption: string; in_gallery: boolean; sort: number }
export type RateRoute = { id: number; group_title: string; route: string; duration: string; sort: number; is_active: boolean }
export type Rate = { route_id: number; class_id: number; price: number }
export type Destination = { id: number; name: string; region_label: string; detail: string; image_url: string | null; storage_path: string | null; show_card: boolean; sort: number; is_active: boolean }
export type ArticleSummary = { id: number; slug: string; title: string; excerpt: string; cover_url: string | null; destination_id: number | null; published_at: string | null }
export type Article = ArticleSummary & { content: string; cover_path: string | null; status: 'draft' | 'published'; created_at: string; updated_at: string }

export type SiteData = {
  classes: FleetClass[]
  units: Unit[]
  photos: Photo[]
  routes: RateRoute[]
  rates: Rate[]
  settings: Record<string, string>
  destinations: Destination[]
  articles: ArticleSummary[]
}

const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort

// Cadangan bila database tidak bisa dihubungi: tampilan yang sama dengan data awal.
export function fallbackData(): SiteData {
  const classes: FleetClass[] = [
    { id: 1, name: 'Big Bus', seats_label: '48/59 kursi', note: 'Konfigurasi 45, 48, 50, atau 59 kursi. Toilet pada konfigurasi 48 kursi; toilet dan area merokok pada konfigurasi 45 kursi.', sort: 1, is_active: true },
    { id: 2, name: 'Big Bus Luxury', seats_label: '32 kursi', note: 'Pilihan Big Bus VIP.', sort: 2, is_active: true },
    { id: 3, name: 'Medium Long', seats_label: '39/36 kursi', note: 'Medium Long 39/36 kursi tercantum dengan toilet di brosur.', sort: 3, is_active: true },
    { id: 4, name: 'Medium Short', seats_label: '31 kursi', note: 'Medium Bus untuk rombongan menengah.', sort: 4, is_active: true },
    { id: 5, name: 'Hiace Premio', seats_label: '14 kursi', note: 'Pilihan kendaraan untuk rombongan kecil.', sort: 5, is_active: true },
    { id: 6, name: 'Sprinter', seats_label: '8 kursi', note: 'Pilihan terkecil dalam katalog armada.', sort: 6, is_active: true },
  ]
  const colToClass = [1, 3, 4, 2] // urutan kolom di rateGroups: Big Bus, Medium Long, Medium Short, VIP
  const routes: RateRoute[] = []
  const rates: Rate[] = []
  let id = 0
  for (const g of rateGroups) for (const [route, duration, prices] of g.rows) {
    id += 1
    routes.push({ id, group_title: g.title, route, duration, sort: id, is_active: true })
    prices.forEach((p, i) => rates.push({ route_id: id, class_id: colToClass[i], price: p * 1000 }))
  }
  const gal = (n: number, url: string, caption: string): Photo => ({ id: 100 + n, unit_id: null, kind: 'general', url, storage_path: null, caption, in_gallery: true, sort: n })
  return {
    classes,
    units: [{ id: 1, class_id: 1, name: 'Jetbus 5 · 59 Kursi', description: 'Big Bus untuk perjalanan jarak jauh. Konfirmasi ketersediaan unit untuk tanggal perjalananmu.', specs: '', seats: 59, features: [], is_featured: true, is_active: true, sort: 1 }],
    photos: [
      { id: 1, unit_id: 1, kind: 'unit', url: '/images/malika-fleet.webp', storage_path: null, caption: 'Jetbus 5 Malika Wisata berlatar gedung kota', in_gallery: false, sort: 1 },
      { id: 2, unit_id: 1, kind: 'unit', url: '/images/malika-bus.webp', storage_path: null, caption: 'Jetbus 5 Malika Wisata tampak depan dan samping', in_gallery: false, sort: 2 },
      gal(1, '/images/malika-bus.webp', 'Tampak depan dan samping Jetbus 5'),
      gal(2, '/images/malika-fleet.webp', 'Jetbus 5 dengan livery Malika Wisata'),
      gal(3, '/images/malika-ali.webp', 'Bus Ali Bin Abi Thalib'),
      gal(4, '/images/malika-hamzah.webp', 'Bus Hamzah Bin Abdul Muthalib'),
      gal(5, '/images/malika-pool.webp', 'Armada Malika Wisata — foto dari halaman Layanan'),
    ],
    routes,
    rates,
    settings: {
      rates_label: 'Tarif 2024',
      rates_intro: 'Referensi dari brosur resmi 2024, bukan jaminan harga saat ini. Konfirmasi tarif, diskon, dan ketersediaan melalui hotline Malika.',
      rates_terms: 'Termasuk bahan bakar dan jasa pengemudi. Tambahan jam dikenai tarif lembur.\nBelum termasuk tol, parkir, makan, tip kru, dan penyeberangan.\nDP 30% saat reservasi, pelunasan paling lambat H-5. DP tidak dapat dikembalikan; perubahan tanggal dapat diajukan.\nKonfirmasi kembali ketentuan dan rekening resmi ke hotline sebelum membayar.',
    },
    destinations: [
      { id: 1, name: 'Yogyakarta', region_label: 'DI YOGYAKARTA', detail: 'Candi, budaya & kuliner', image_url: '/images/yogyakarta.webp', storage_path: null, show_card: true, sort: 1, is_active: true },
      { id: 2, name: 'Solo', region_label: 'JAWA TENGAH', detail: 'Keraton & pesona Jawa', image_url: '/images/solo.webp', storage_path: null, show_card: true, sort: 2, is_active: true },
      { id: 3, name: 'Jakarta', region_label: 'DKI JAKARTA', detail: 'Wisata kota & acara bisnis', image_url: '/images/jakarta.webp', storage_path: null, show_card: true, sort: 3, is_active: true },
      ...['Bandung', 'Bogor', 'Semarang', 'Surabaya', 'Malang'].map((name, i): Destination => ({ id: 4 + i, name, region_label: '', detail: '', image_url: null, storage_path: null, show_card: false, sort: 4 + i, is_active: true })),
    ],
    articles: [],
  }
}

async function loadAll(): Promise<SiteData> {
  const [classes, units, photos, routes, rates, settings, destinations, articles] = await Promise.all([
    supabase.from('fleet_classes').select('*').eq('is_active', true).order('sort'),
    supabase.from('units').select('*').eq('is_active', true).order('sort'),
    supabase.from('photos').select('*').order('sort'),
    supabase.from('rate_routes').select('*').eq('is_active', true).order('sort'),
    supabase.from('rates').select('*'),
    supabase.from('site_settings').select('*'),
    supabase.from('destinations').select('*').eq('is_active', true).order('sort'),
    supabase.from('articles').select('id,slug,title,excerpt,cover_url,destination_id,published_at').eq('status', 'published').order('published_at', { ascending: false }),
  ])
  for (const r of [classes, units, photos, routes, rates, settings, destinations, articles]) if (r.error) throw r.error
  const set: Record<string, string> = {}
  for (const s of settings.data ?? []) set[s.key] = s.value
  return {
    classes: (classes.data ?? []) as FleetClass[],
    units: (units.data ?? []) as Unit[],
    photos: ((photos.data ?? []) as Photo[]).sort(bySort),
    routes: (routes.data ?? []) as RateRoute[],
    rates: (rates.data ?? []) as Rate[],
    settings: set,
    destinations: (destinations.data ?? []) as Destination[],
    articles: (articles.data ?? []) as ArticleSummary[],
  }
}

const CACHE_KEY = 'malika-site-v2'
function readCache(): SiteData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? (JSON.parse(raw) as SiteData) : null
  } catch { return null }
}

export function useSiteData() {
  const [data, setData] = useState<SiteData>(() => readCache() ?? fallbackData())
  useEffect(() => {
    let off = false
    loadAll().then(d => {
      if (off || !d.classes.length) return
      setData(d)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(d)) } catch { /* penyimpanan penuh/diblokir: abaikan */ }
    }).catch(() => { /* tetap pakai data tersimpan/cadangan */ })
    return () => { off = true }
  }, [])
  return data
}

export async function fetchArticle(slug: string): Promise<Article | null> {
  const { data } = await supabase.from('articles').select('*').eq('slug', slug).eq('status', 'published').maybeSingle()
  return (data as Article | null) ?? null
}

export function priceOf(data: SiteData, routeId: number, classId: number) {
  return data.rates.find(r => r.route_id === routeId && r.class_id === classId)?.price
}
