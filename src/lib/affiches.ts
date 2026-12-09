/** Affiches à partager en story (1080×1920) : jour de match et résultat. */
type ActionLite = { side: string; kind: string; member_id: string | null; minute: number }
export type MatchInfo = { opponent: string | null; is_home: boolean | null; starts_at: string; location: string | null; competition?: string | null }

const TZ = 'Europe/Paris'
const COMPET: Record<string, string> = { championnat: 'CHAMPIONNAT', coupe: 'COUPE', amical: 'AMICAL' }

/** Buteuses dans l'ordre de leur premier but : « Léa ×2 », « Zoé ». */
export function resumeButs(actions: ActionLite[], names: Map<string, string>): string[] {
  const n = new Map<string, number>()
  for (const a of [...actions].sort((x, y) => x.minute - y.minute)) {
    if (a.side === 'nous' && a.kind === 'but' && a.member_id) n.set(a.member_id, (n.get(a.member_id) ?? 0) + 1)
  }
  return [...n].map(([id, k]) => (names.get(id) ?? '?') + (k > 1 ? ` ×${k}` : ''))
}

export function afficheMatchTextes(m: MatchInfo) {
  const d = new Date(m.starts_at)
  const date = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(d).toUpperCase()
  const heure = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(d).replace(':', 'H')
  const parts = (m.location ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const ville = parts.length > 1 ? parts[parts.length - 1].replace(/^\d{5}\s*/, '') : ''
  const lieu = parts.length ? (ville ? `${parts[0]} · ${ville}` : parts[0]) : ''
  const badge = [m.competition ? COMPET[m.competition] : null, m.is_home ? 'DOMICILE' : 'EXTÉRIEUR'].filter(Boolean).join(' · ')
  return { date, heure, lieu, badge }
}

// ---------- Dessin (navigateur) ----------
const C = { ink: '#0E1729', navy: '#1B2A4A', rose: '#E0457B', creme: '#F4F0EA', mist: '#96A3BE' }
const W = 1080, H = 1920

async function prepare(): Promise<{ c: HTMLCanvasElement; g: CanvasRenderingContext2D; logo: HTMLImageElement }> {
  await Promise.all(['800 120px "Barlow Condensed"', '700 60px "Barlow Condensed"', '600 40px "Inter Variable"'].map((f) => document.fonts?.load(f).catch(() => {})))
  const logo = new Image(); logo.src = '/icons/icon-512.png'
  await new Promise((r) => { logo.onload = r; logo.onerror = r })
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, C.navy); bg.addColorStop(1, C.ink)
  g.fillStyle = bg; g.fillRect(0, 0, W, H)
  g.fillStyle = 'rgba(255,255,255,0.025)'
  for (let x = 0; x < W; x += 120) g.fillRect(x, 0, 60, H)
  const glow = g.createRadialGradient(W, 0, 0, W, 0, 900); glow.addColorStop(0, 'rgba(224,69,123,0.45)'); glow.addColorStop(1, 'rgba(224,69,123,0)')
  g.fillStyle = glow; g.fillRect(0, 0, W, H)
  g.textAlign = 'center'
  return { c, g, logo }
}

const display = (size: number, weight = 800) => `${weight} ${size}px "Barlow Condensed", sans-serif`
function fitText(g: CanvasRenderingContext2D, text: string, max: number, size: number, weight = 800) {
  let s = size
  do { g.font = display(s, weight); s -= 4 } while (g.measureText(text).width > max && s > 40)
}
function cercle(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill()
}
function logoRond(g: CanvasRenderingContext2D, logo: HTMLImageElement, x: number, y: number, d: number) {
  g.save(); g.beginPath(); g.arc(x + d / 2, y + d / 2, d * 0.47, 0, Math.PI * 2); g.clip(); g.drawImage(logo, x, y, d, d); g.restore()
}
function initiales(nom: string) { return nom.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() }

export async function dessinerAfficheMatch(m: MatchInfo): Promise<HTMLCanvasElement> {
  const { c, g, logo } = await prepare()
  const t = afficheMatchTextes(m)
  g.fillStyle = C.rose; g.font = display(64, 700); g.fillText('JOUR DE MATCH', W / 2, 250)
  g.fillStyle = C.mist; g.font = display(44, 700); g.fillText(t.badge, W / 2, 320)
  // Logos
  logoRond(g, logo, 120, 460, 360)
  cercle(g, 780, 640, 180, 'rgba(255,255,255,0.10)')
  g.fillStyle = C.creme; g.font = display(150); g.fillText(initiales(m.opponent ?? '?'), 780, 690)
  g.fillStyle = C.rose; g.font = display(90); g.fillText('VS', W / 2, 670)
  // Adversaire
  g.fillStyle = C.creme; fitText(g, (m.opponent ?? 'Adversaire').toUpperCase(), W - 140, 150); g.fillText((m.opponent ?? 'Adversaire').toUpperCase(), W / 2, 1010)
  // Date et heure
  g.fillStyle = C.rose; g.fillRect(140, 1110, W - 280, 6)
  g.fillStyle = C.creme; fitText(g, t.date, W - 160, 96, 700); g.fillText(t.date, W / 2, 1250)
  g.fillStyle = C.rose; g.font = display(220); g.fillText(t.heure, W / 2, 1480)
  if (t.lieu) { g.fillStyle = C.mist; g.font = '600 40px "Inter Variable", sans-serif'; g.fillText(t.lieu, W / 2, 1580) }
  g.fillStyle = C.creme; g.font = display(56, 700); g.fillText('ALLEZ SIMENCOURT !', W / 2, 1760)
  g.fillStyle = C.mist; g.font = '600 32px "Inter Variable", sans-serif'; g.fillText('@simencourt_feminin', W / 2, 1830)
  return c
}

export async function dessinerAfficheResultat(o: { opponent: string; is_home: boolean | null; nous: number; eux: number; buteuses: string[]; mvp: string | null; date: string }): Promise<HTMLCanvasElement> {
  const { c, g, logo } = await prepare()
  const issue = o.nous > o.eux ? 'VICTOIRE' : o.nous < o.eux ? 'DÉFAITE' : 'MATCH NUL'
  g.fillStyle = C.rose; g.font = display(64, 700); g.fillText('RÉSULTAT', W / 2, 250)
  g.fillStyle = C.mist; g.font = display(44, 700); g.fillText(o.date, W / 2, 320)
  logoRond(g, logo, 110, 420, 300)
  cercle(g, 820, 570, 150, 'rgba(255,255,255,0.10)')
  g.fillStyle = C.creme; g.font = display(120); g.fillText(initiales(o.opponent), 820, 612)
  const [gauche, droite] = o.is_home === false ? [o.eux, o.nous] : [o.nous, o.eux]
  g.fillStyle = C.creme; g.font = display(300); g.fillText(`${gauche} - ${droite}`, W / 2, 1080)
  g.fillStyle = C.rose; g.font = display(110); g.fillText(issue, W / 2, 1230)
  g.fillStyle = C.mist; fitText(g, (o.is_home === false ? `${o.opponent} – Simencourt` : `Simencourt – ${o.opponent}`).toUpperCase(), W - 160, 56, 700)
  g.fillText((o.is_home === false ? `${o.opponent} – Simencourt` : `Simencourt – ${o.opponent}`).toUpperCase(), W / 2, 1310)
  let y = 1430
  if (o.buteuses.length) {
    g.fillStyle = C.rose; g.font = display(48, 700); g.fillText('⚽ BUTEUSES', W / 2, y); y += 70
    g.fillStyle = C.creme; g.font = '600 46px "Inter Variable", sans-serif'
    for (const b of o.buteuses.slice(0, 4)) { g.fillText(b, W / 2, y); y += 62 }
  }
  if (o.mvp) { y += 20; g.fillStyle = C.rose; g.font = display(48, 700); g.fillText('🏅 JOUEUSE DU MATCH', W / 2, y); y += 70; g.fillStyle = C.creme; g.font = '700 52px "Inter Variable", sans-serif'; g.fillText(o.mvp, W / 2, y) }
  g.fillStyle = C.mist; g.font = '600 32px "Inter Variable", sans-serif'; g.fillText('@simencourt_feminin', W / 2, 1850)
  return c
}

/** Partage l'image (story Instagram, TikTok, WhatsApp…) ou la télécharge si le partage n'est pas possible. */
export async function partagerCanvas(c: HTMLCanvasElement, fichier: string, titre: string): Promise<void> {
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'))
  const file = new File([blob], fichier, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: titre }); return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fichier; a.click()
}
