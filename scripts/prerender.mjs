// Dijalankan setelah `vite build`: membuat halaman HTML statis untuk tiap artikel & golongan armada,
// plus sitemap.xml, robots.txt, dan 404.html (cadangan untuk SPA). Membuat artikel bisa dibaca Google.
import fs from 'node:fs'
import path from 'node:path'

const SITE = 'https://garasibusmalika.com'
const SB = 'https://mvzruglydsikdpetlqur.supabase.co'
const KEY = 'sb_publishable_mbKpohIFj_1v0fv-Gp12lA_aj9DDGab'
const dist = path.resolve('dist')
const tpl = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slugify = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const abs = u => !u ? `${SITE}/og-image.jpg` : /^https?:/i.test(u) ? u : SITE + (u.startsWith('/') ? u : '/' + u)

async function rest(table, query) {
  const r = await fetch(`${SB}/rest/v1/${table}?${query}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })
  if (!r.ok) throw new Error(`${table}: ${r.status}`)
  return r.json()
}

async function load() {
  if (process.env.PRERENDER_FIXTURE) return JSON.parse(fs.readFileSync(process.env.PRERENDER_FIXTURE, 'utf8'))
  try {
    const [articles, classes, units, photos] = await Promise.all([
      rest('articles', 'select=*&status=eq.published&order=published_at.desc'),
      rest('fleet_classes', 'select=*&is_active=eq.true&order=sort'),
      rest('units', 'select=*&is_active=eq.true&order=sort'),
      rest('photos', 'select=*&order=sort'),
    ])
    return { articles, classes, units, photos }
  } catch (e) {
    console.warn('[prerender] data tidak terjangkau, hanya halaman dasar dibuat:', e.message)
    return { articles: [], classes: [], units: [], photos: [] }
  }
}

// Markdown sederhana (selaras dengan penyaji di src/lib/markdown.tsx), keluaran HTML aman.
function inline(t) {
  return esc(t)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => /^(https?:\/\/|\/)/.test(u) ? `<img src="${u}" alt="${a}" loading="lazy">` : '')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => /^(https?:\/\/|\/|#)/.test(u) ? `<a href="${u}">${a}</a>` : a)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
}
function md(src) {
  const L = String(src ?? '').replace(/\r\n/g, '\n').split('\n'); const out = []; let i = 0
  while (i < L.length) {
    const l = L[i]
    if (!l.trim()) { i++; continue }
    let m
    if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { out.push(`<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`); i++ }
    else if (/^---+$/.test(l.trim())) { out.push('<hr>'); i++ }
    else if (/^>\s?/.test(l)) { const b = []; while (i < L.length && /^>\s?/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${inline(b.join(' '))}</blockquote>`) }
    else if (/^[-*]\s+/.test(l)) { const b = []; while (i < L.length && /^[-*]\s+/.test(L[i])) b.push(L[i++].replace(/^[-*]\s+/, '')); out.push(`<ul>${b.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`) }
    else if (/^\d+[.)]\s+/.test(l)) { const b = []; while (i < L.length && /^\d+[.)]\s+/.test(L[i])) b.push(L[i++].replace(/^\d+[.)]\s+/, '')); out.push(`<ol>${b.map(x => `<li>${inline(x)}</li>`).join('')}</ol>`) }
    else { const b = []; while (i < L.length && L[i].trim() && !/^(#{1,3}\s|---+$|>\s?|[-*]\s+|\d+[.)]\s+)/.test(L[i])) b.push(L[i++]); out.push(`<p>${inline(b.join(' '))}</p>`) }
  }
  return out.join('\n')
}

function page({ title, description, urlPath, image, body = '', ld = [] }) {
  const url = SITE + urlPath
  let h = tpl
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
  const setMeta = (attr, name, val) => {
    const re = new RegExp(`<meta ${attr}="${name}"[^>]*>`)
    const tag = `<meta ${attr}="${name}" content="${esc(val)}">`
    h = re.test(h) ? h.replace(re, tag) : h.replace('</head>', `  ${tag}\n  </head>`)
  }
  setMeta('name', 'description', description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:url', url)
  setMeta('property', 'og:image', image)
  setMeta('name', 'twitter:image', image)
  if (!image.endsWith('/og-image.jpg')) h = h.replace(/<meta property="og:image:(width|height|type)"[^>]*>\s*/g, '')
  const extra = [`<link rel="canonical" href="${url}">`, ...ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`)].join('\n  ')
  h = h.replace('</head>', `  ${extra}\n  </head>`)
  if (body) h = h.replace('<div id="root"></div>', `<div id="root"><main style="max-width:760px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif;line-height:1.6">${body}</main></div>`)
  return h
}

function write(rel, html) {
  const f = path.join(dist, rel)
  fs.mkdirSync(path.dirname(f), { recursive: true })
  fs.writeFileSync(f, html)
}

const data = await load()
const urls = [{ loc: '/', pri: '1.0' }, { loc: '/inspirasi/', pri: '0.7' }]
const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) })

// Beranda: data bisnis lokal
const business = {
  '@context': 'https://schema.org', '@type': ['LocalBusiness', 'TravelAgency'], '@id': `${SITE}/#bisnis`,
  name: 'Malika Trans Utama', alternateName: 'Malika Wisata', url: `${SITE}/`, image: `${SITE}/og-image.jpg`, logo: `${SITE}/favicon-512.png`,
  description: 'Sewa bus pariwisata untuk wisata, ziarah, study tour, dan perjalanan rombongan di Jabodetabek dan seluruh Indonesia.',
  telephone: '+6281211120080', email: 'malikatrans23@gmail.com', priceRange: 'Rp',
  address: { '@type': 'PostalAddress', streetAddress: 'Jl. Sangego Bayur, RT.002/RW.004, Koang Jaya, Karawaci', addressLocality: 'Kota Tangerang', addressRegion: 'Banten', postalCode: '15112', addressCountry: 'ID' },
  geo: { '@type': 'GeoCoordinates', latitude: -6.16405, longitude: 106.627708 },
  areaServed: 'Indonesia',
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday'], opens: '09:00', closes: '18:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Thursday', 'Friday'], opens: '09:00', closes: '20:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '09:00', closes: '18:00' },
  ],
  sameAs: ['https://www.instagram.com/busmalikawisata/', 'https://id-id.facebook.com/busmalikawisata/', 'https://www.tiktok.com/@malikawisata.trans'],
}
const homeTitle = (tpl.match(/<title>([\s\S]*?)<\/title>/) ?? [])[1] ?? 'Malika Trans Utama'
const homeDesc = (tpl.match(/<meta name="description" content="([^"]*)"/) ?? [])[1] ?? ''
write('index.html', page({ title: homeTitle, description: homeDesc, urlPath: '/', image: `${SITE}/og-image.jpg`, ld: [business] }))

// Daftar artikel
const published = data.articles
write('inspirasi/index.html', page({
  title: 'Artikel & Tips Perjalanan Rombongan | Malika Trans Utama',
  description: 'Cerita, panduan, dan ide rute wisata untuk rombongan: tujuan, tips, dan rekomendasi bus dari Malika Trans Utama.',
  urlPath: '/inspirasi/', image: `${SITE}/og-image.jpg`,
  body: `<h1>Artikel &amp; Tips Perjalanan</h1><ul>${published.map(a => `<li><a href="/inspirasi/${esc(a.slug)}/">${esc(a.title)}</a> — ${esc(a.excerpt)}</li>`).join('')}</ul>`,
  ld: [crumbs([['Beranda', '/'], ['Artikel', '/inspirasi/']])],
}))

for (const a of published) {
  const p = `/inspirasi/${a.slug}/`
  urls.push({ loc: p, pri: '0.8', lastmod: (a.updated_at || a.published_at || '').slice(0, 10) })
  const img = abs(a.cover_url)
  write(`inspirasi/${a.slug}/index.html`, page({
    title: `${a.title} | Malika Trans Utama`, description: a.excerpt || a.title, urlPath: p, image: img,
    body: `<p><a href="/inspirasi/">← Semua artikel</a></p><article><h1>${esc(a.title)}</h1>${a.cover_url ? `<img src="${esc(a.cover_url)}" alt="${esc(a.title)}" style="max-width:100%;border-radius:12px">` : ''}${md(a.content)}</article><p><a href="/#rencana">Pesan bus untuk perjalanan ini</a></p>`,
    ld: [
      { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.excerpt || a.title, image: [img], datePublished: a.published_at || undefined, dateModified: a.updated_at || a.published_at || undefined, mainEntityOfPage: SITE + p, author: { '@type': 'Organization', name: 'Malika Trans Utama' }, publisher: { '@type': 'Organization', name: 'Malika Trans Utama', logo: { '@type': 'ImageObject', url: `${SITE}/favicon-512.png` } } },
      crumbs([['Beranda', '/'], ['Artikel', '/inspirasi/'], [a.title, p]]),
    ],
  }))
}

// Halaman golongan armada
for (const c of data.classes) {
  const slug = slugify(c.name); const p = `/armada/${slug}/`
  urls.push({ loc: p, pri: '0.8' })
  const us = data.units.filter(u => u.class_id === c.id)
  const first = us.map(u => data.photos.find(x => x.unit_id === u.id && x.kind === 'unit') ?? data.photos.find(x => x.unit_id === u.id && x.kind === 'spec')).find(Boolean)
  write(`armada/${slug}/index.html`, page({
    title: `Sewa Bus ${c.name} (${c.seats_label}) | Malika Trans Utama`,
    description: `Sewa bus ${c.name} ${c.seats_label} dari Malika Trans Utama. ${c.note || ''}`.trim().slice(0, 190),
    urlPath: p, image: abs(first?.url),
    body: `<p><a href="/#armada">← Semua golongan</a></p><h1>Sewa Bus ${esc(c.name)}</h1><p>${esc(c.seats_label)}. ${esc(c.note)}</p>${us.length ? `<ul>${us.map(u => `<li><strong>${esc(u.name)}</strong>${u.seats ? ` — ${u.seats} kursi` : ''}${u.description ? `. ${esc(u.description)}` : ''}</li>`).join('')}</ul>` : ''}<p><a href="/#rencana">Tanya harga &amp; pesan</a></p>`,
    ld: [crumbs([['Beranda', '/'], ['Armada', '/#armada'], [c.name, p]])],
  }))
}

// 404.html = cadangan SPA (artikel yang baru terbit tetap terbuka sebelum halaman statisnya dibuat)
fs.writeFileSync(path.join(dist, '404.html'), tpl)
const today = new Date().toISOString().slice(0, 10)
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u.loc}</loc><lastmod>${u.lastmod || today}</lastmod><priority>${u.pri}</priority></url>`).join('\n')}\n</urlset>\n`)
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${SITE}/sitemap.xml\n`)
console.log(`[prerender] ${published.length} artikel, ${data.classes.length} golongan, ${urls.length} URL di sitemap`)
