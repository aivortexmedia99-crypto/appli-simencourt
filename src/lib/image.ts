export function fitWithin(w: number, h: number, max: number): { w: number; h: number } {
  const r = Math.min(1, max / Math.max(w, h))
  return { w: Math.round(w * r), h: Math.round(h * r) }
}

/** Réduit et recompresse une photo en JPEG (≤ 1600 px) avant l'envoi : plus rapide, et sans les données GPS de l'original. */
export async function compressImage(file: File, max = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const { w, h } = fitWithin(bmp.width, bmp.height, max)
  const c = document.createElement('canvas'); c.width = w; c.height = h
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('compression'))), 'image/jpeg', quality))
}
