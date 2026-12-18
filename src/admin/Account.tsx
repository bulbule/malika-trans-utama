import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Card, Label, PageTitle, btnPrimary, errText, inputCls, notify } from './ui'

export default function Account({ email }: { email: string }) {
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (pw.length < 8) return notify('Password minimal 8 karakter.', 'err')
    if (pw !== pw2) return notify('Kedua password tidak sama.', 'err')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return notify(errText(error), 'err')
    setPw(''); setPw2('')
    notify('Password berhasil diganti.')
  }
  return <>
    <PageTitle title="Akun"/>
    <Card className="max-w-md">
      <p className="text-sm text-muted">Masuk sebagai</p>
      <p className="font-bold">{email}</p>
      <form onSubmit={save} className="mt-4 space-y-3">
        <h3 className="font-display text-lg font-extrabold">Ganti password</h3>
        <Label text="Password baru" hint="(minimal 8 karakter)"><input className={inputCls} type="password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)}/></Label>
        <Label text="Ulangi password baru"><input className={inputCls} type="password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)}/></Label>
        <button className={btnPrimary} disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan password'}</button>
      </form>
    </Card>
  </>
}
