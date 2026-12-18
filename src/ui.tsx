import { useState } from 'react'
import type { ReactNode } from 'react'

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
export type Glyph = keyof typeof glyphs
export function Icon({ name, size = 20 }: { name: Glyph; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{glyphs[name]}</svg>
}

export const wrap = 'mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12'
export const outline = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-sm font-bold hover:bg-cream'
export const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-red px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#a8102a]'

// Nama berkas lokal ("malika-bus") atau alamat penuh ("/images/x.webp", "https://...") sama-sama diterima.
export function imageSrc(src: string) {
  return /^(\/|https?:)/.test(src) ? src : `/images/${src}.webp`
}

export function Picture({ src, alt, className, fallback = 'Gambar tidak tersedia', loading }: { src: string; alt: string; className: string; fallback?: string; loading?: 'lazy' | 'eager' }) {
  const [failed, setFailed] = useState(false)
  return failed ? <div className={`${className} grid place-items-center bg-[#203447] p-4 pt-6 text-center text-sm text-white`}><span>{fallback}</span></div> : <img className={className} src={imageSrc(src)} alt={alt} loading={loading} onError={() => setFailed(true)}/>
}

export function Brand({ light = false, onHome }: { light?: boolean; onHome: () => void }) {
  return <button onClick={onHome} aria-label="Malika Trans Utama, Home" className={`inline-flex min-h-11 items-center gap-2.5 text-left ${light ? 'text-white' : 'text-ink'}`}>
    <Picture src="malika-logo" alt="" fallback="MTU" className="size-[46px] rounded-lg bg-white object-contain p-0.5"/>
    <span className="flex flex-col"><b className="font-display text-[24px] leading-none font-extrabold tracking-[-.06em]">Malika<span className={light ? 'text-[#ff9bad]' : 'text-brand-red'}>.</span></b><span className={`mt-1 text-xs font-extrabold leading-none tracking-[.12em] ${light ? 'text-white' : 'text-brand-blue'}`}>TRANS UTAMA</span></span>
  </button>
}

export function SectionHeading({ id, tag, title, children }: { id: string; tag: string; title: string; children?: ReactNode }) {
  return <div>
    <p className="mb-2 flex items-center gap-2 text-xs font-extrabold tracking-[.17em] uppercase text-brand-blue"><span className="h-px w-5 bg-brand-red"/>{tag}</p>
    <h2 id={id} className="font-display text-[clamp(2rem,3.5vw,3rem)] leading-tight font-extrabold tracking-[-.055em]">{title}</h2>
    {children && <div className="mt-3 max-w-2xl space-y-3 text-base leading-relaxed text-muted">{children}</div>}
  </div>
}

export function rupiah(n: number) {
  return `Rp${n.toLocaleString('id-ID')}`
}
