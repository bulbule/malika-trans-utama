import type { ReactNode } from 'react'

// Penyaji teks artikel yang aman: tidak memakai HTML mentah, hanya elemen React.
// Didukung: # ## ### judul, **tebal**, *miring*, [tautan](https://..), ![foto](url), - daftar, 1. daftar angka, > kutipan, --- garis.

const safeUrl = (u: string) => (/^(https?:\/\/|\/|#)/i.test(u.trim()) ? u.trim() : '#')

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(!\[([^\]]*)\]\(([^)\s]+)\))|(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const k = `${key}-${i++}`
    if (m[1]) out.push(<img key={k} src={safeUrl(m[3])} alt={m[2]} loading="lazy" className="my-3 w-full rounded-xl"/>)
    else if (m[4]) out.push(<a key={k} href={safeUrl(m[6])} target={/^https?:/i.test(m[6]) ? '_blank' : undefined} rel="noreferrer" className="font-bold text-brand-blue underline">{m[5]}</a>)
    else if (m[7]) out.push(<strong key={k}>{m[8]}</strong>)
    else if (m[9]) out.push(<em key={k}>{m[10]}</em>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let n = 0
  while (i < lines.length) {
    const line = lines[i]
    const key = `b${n++}`
    if (!line.trim()) { i++; continue }
    const h = /^(#{1,3})\s+(.*)$/.exec(line)
    if (h) {
      const level = h[1].length
      const cls = level === 1 ? 'mt-8 text-3xl' : level === 2 ? 'mt-7 text-2xl' : 'mt-6 text-xl'
      blocks.push(<h3 key={key} className={`font-display font-extrabold leading-tight tracking-tight text-ink ${cls}`}>{inline(h[2], key)}</h3>)
      i++
    } else if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={key} className="my-6 border-line"/>); i++
    } else if (/^>\s?/.test(line)) {
      const buf: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''))
      blocks.push(<blockquote key={key} className="my-4 border-l-4 border-brand-red bg-cream px-4 py-2 text-muted">{inline(buf.join(' '), key)}</blockquote>)
    } else if (/^[-*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^[-*]\s+/, ''))
      blocks.push(<ul key={key} className="my-3 list-disc space-y-1 pl-6">{items.map((t, j) => <li key={j}>{inline(t, `${key}-${j}`)}</li>)}</ul>)
    } else if (/^\d+[.)]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\d+[.)]\s+/, ''))
      blocks.push(<ol key={key} className="my-3 list-decimal space-y-1 pl-6">{items.map((t, j) => <li key={j}>{inline(t, `${key}-${j}`)}</li>)}</ol>)
    } else {
      const buf: string[] = []
      while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|---+$|>\s?|[-*]\s+|\d+[.)]\s+)/.test(lines[i])) buf.push(lines[i++])
      blocks.push(<p key={key} className="my-3 leading-relaxed">{inline(buf.join(' '), key)}</p>)
    }
  }
  return <div className="text-base text-ink">{blocks}</div>
}
