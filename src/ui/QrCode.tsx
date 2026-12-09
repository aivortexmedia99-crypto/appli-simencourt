import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

/** QR code d'un lien, dessiné en SVG (net à toutes les tailles, imprimable). */
export function QrCode({ value, label, size = 200 }: { value: string; label: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    QRCode.toString(value, { type: 'svg', margin: 1, color: { dark: '#0E1729', light: '#FFFFFF' } })
      .then((svg) => setSrc('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))).catch(() => setSrc(null))
  }, [value])
  if (!src) return null
  return <img src={src} alt={label} width={size} height={size} className="rounded-2xl bg-white p-2" />
}
