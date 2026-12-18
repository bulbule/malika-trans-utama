import { supabase } from './supabase'

// Perkecil foto dari HP (sering 5-10 MB) sebelum diunggah supaya website tetap ringan.
export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Foto tidak bisa dibaca. Gunakan format JPG, PNG, atau WebP.')
  }
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale)
  const h = Math.round(bmp.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  const toBlob = (type: string) => new Promise<Blob | null>(res => canvas.toBlob(res, type, quality))
  const hasAlpha = /png|webp|gif/.test(file.type)
  let blob = await toBlob('image/webp')
  // Beberapa browser (Safari) tidak bisa membuat WebP; PNG menjaga latar transparan.
  if (!blob || blob.type !== 'image/webp') blob = hasAlpha ? await toBlob('image/png') : await toBlob('image/jpeg')
  if (!blob) throw new Error('Foto gagal diproses.')
  return blob
}

export async function uploadImage(file: File, folder: string): Promise<{ url: string; path: string }> {
  const blob = await compressImage(file)
  const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg'
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw new Error(`Gagal mengunggah foto: ${error.message}`)
  return { url: supabase.storage.from('media').getPublicUrl(path).data.publicUrl, path }
}

export async function removeImage(path?: string | null) {
  if (path) await supabase.storage.from('media').remove([path])
}
