import { slotsFor } from './formations'

/** Dessine la compo sur un terrain (1080×1350) et la partage (ou la télécharge si le partage n'est pas possible). */
export async function shareCompoImage(opts: { formation: string; placements: Record<string, string>; names: Map<string, string>; title: string }): Promise<void> {
  const W = 1080, H = 1350, c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = '#1B2A4A'; g.fillRect(0, 0, W, H)
  g.fillStyle = '#E0457B'; g.font = 'bold 48px system-ui, sans-serif'; g.textAlign = 'center'
  g.fillText(opts.title, W / 2, 80)
  const fx = 60, fy = 130, fw = W - 120, fh = H - 190
  g.fillStyle = '#2E7D4F'; g.fillRect(fx, fy, fw, fh)
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4
  g.strokeRect(fx, fy, fw, fh)
  g.beginPath(); g.moveTo(fx, fy + fh / 2); g.lineTo(fx + fw, fy + fh / 2); g.stroke()
  g.beginPath(); g.arc(W / 2, fy + fh / 2, 90, 0, Math.PI * 2); g.stroke()
  g.strokeRect(W / 2 - 200, fy + fh - 160, 400, 160); g.strokeRect(W / 2 - 200, fy, 400, 160)
  for (const s of slotsFor(opts.formation)) {
    const x = fx + (s.x / 100) * fw, y = fy + (s.y / 100) * fh
    g.fillStyle = '#E0457B'; g.beginPath(); g.arc(x, y, 42, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#fff'; g.font = 'bold 26px system-ui, sans-serif'; g.fillText(s.label, x, y + 9)
    const name = opts.names.get(opts.placements[s.id] ?? '') ?? '—'
    g.font = 'bold 32px system-ui, sans-serif'; g.fillText(name, x, y + 82)
  }
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'))
  const file = new File([blob], 'compo-simencourt.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: opts.title }); return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click()
}
