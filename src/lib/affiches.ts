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

export type InfosMvp = { nom: string; numero: number | null; poste: string | null; buts: number; passes: number; votes: number; opponent: string | null }
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 'S' : ''}`
/** Textes de l'affiche « joueuse de la semaine ». */
export function mvpTextes(m: InfosMvp) {
  const [prenom, ...reste] = m.nom.trim().split(/\s+/)
  return {
    titre: 'JOUEUSE DE LA SEMAINE', prenom: prenom.toUpperCase(), nom: reste.join(' ').toUpperCase(),
    badge: m.numero != null ? String(m.numero) : initiales(m.nom), ligne: (m.poste ?? '').toUpperCase(),
    stats: [...(m.buts ? [pluriel(m.buts, 'BUT')] : []), ...(m.passes ? [pluriel(m.passes, 'PASSE')] : [])],
    pied: `${m.opponent ? `vs ${m.opponent} · ` : ''}${m.votes} vote${m.votes > 1 ? 's' : ''} de l’équipe`,
  }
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

export async function dessinerAfficheMatch(m: MatchInfo, sponsors: string[] = []): Promise<HTMLCanvasElement> {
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
  const bas = await bandeauSponsors(g, sponsors)
  g.fillStyle = C.creme; g.font = display(56, 700); g.fillText('ALLEZ SIMENCOURT !', W / 2, 1760 - bas)
  g.fillStyle = C.mist; g.font = '600 32px "Inter Variable", sans-serif'; g.fillText('@simencourt_feminin', W / 2, 1830 - bas)
  return c
}

export async function dessinerAfficheResultat(o: { opponent: string; is_home: boolean | null; nous: number; eux: number; buteuses: string[]; mvp: string | null; date: string }, sponsors: string[] = []): Promise<HTMLCanvasElement> {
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
  // Bas de l'affiche : sponsors puis le compte du club ; le bloc buteuses / joueuse du match s'adapte à la place qui reste.
  const bas = await bandeauSponsors(g, sponsors)
  const handle = 1850 - bas
  g.fillStyle = C.mist; g.font = '600 32px "Inter Variable", sans-serif'; g.fillText('@simencourt_feminin', W / 2, handle)
  const limite = handle - 70
  const hauteur = (n: number) => (n ? 70 + n * 62 : 0) + (o.mvp ? 90 + 62 : 0)
  let n = Math.min(4, o.buteuses.length)
  while (n > 1 && 1400 + hauteur(n) > limite) n--
  let y = Math.max(1390, Math.min(1430, limite - hauteur(n) + 50))
  if (n) {
    g.fillStyle = C.rose; g.font = display(48, 700); g.fillText('⚽ BUTEUSES', W / 2, y); y += 70
    g.fillStyle = C.creme; g.font = '600 46px "Inter Variable", sans-serif'
    const liste = o.buteuses.length > n ? [...o.buteuses.slice(0, n - 1), o.buteuses.slice(n - 1).join(', ')] : o.buteuses
    for (const x of liste) {
      let t = 46
      do { g.font = `600 ${t}px "Inter Variable", sans-serif`; t -= 2 } while (g.measureText(x).width > W - 160 && t > 28)
      g.fillText(x, W / 2, y); y += 62
    }
  }
  if (o.mvp) { y += 20; g.fillStyle = C.rose; g.font = display(48, 700); g.fillText('🏅 JOUEUSE DU MATCH', W / 2, y); y += 70; g.fillStyle = C.creme; g.font = '700 52px "Inter Variable", sans-serif'; g.fillText(o.mvp, W / 2, y) }
  return c
}

/** Affiche « compo du jour » : terrain avec les titulaires, remplaçantes, adversaire et heure. */
export async function dessinerAfficheCompo(o: { formation: string; placements: Record<string, string>; names: Map<string, string>; opponent: string | null; is_home: boolean | null; starts_at: string; remplacantes: string[] }, sponsors: string[] = []): Promise<HTMLCanvasElement> {
  const { c, g, logo } = await prepare()
  const t = afficheMatchTextes({ opponent: o.opponent, is_home: o.is_home, starts_at: o.starts_at, location: null })
  logoRond(g, logo, 70, 70, 150)
  g.textAlign = 'left'
  g.fillStyle = C.rose; g.font = display(60, 700); g.fillText('COMPO DU JOUR', 250, 130)
  g.fillStyle = C.creme; fitText(g, `VS ${(o.opponent ?? 'ADVERSAIRE').toUpperCase()}`, W - 320, 84); g.fillText(`VS ${(o.opponent ?? 'ADVERSAIRE').toUpperCase()}`, 250, 215)
  g.textAlign = 'center'
  g.fillStyle = C.mist; g.font = display(44, 700); g.fillText(`${t.date} · ${t.heure} · ${t.badge}`, W / 2, 310)
  // Terrain vertical
  const fx = 90, fy = 360, fw = W - 180, fh = 1080
  const herbe = g.createLinearGradient(0, fy, 0, fy + fh); herbe.addColorStop(0, '#1f5e3c'); herbe.addColorStop(1, '#174a2f')
  g.fillStyle = herbe; g.beginPath(); g.roundRect(fx, fy, fw, fh, 36); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.04)'; for (let i = 0; i < 8; i += 2) g.fillRect(fx, fy + (i * fh) / 8, fw, fh / 8)
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4
  g.beginPath(); g.roundRect(fx + 20, fy + 20, fw - 40, fh - 40, 20); g.stroke()
  g.beginPath(); g.moveTo(fx + 20, fy + fh / 2); g.lineTo(fx + fw - 20, fy + fh / 2); g.stroke()
  g.beginPath(); g.arc(W / 2, fy + fh / 2, 90, 0, Math.PI * 2); g.stroke()
  g.strokeRect(W / 2 - 180, fy + fh - 20 - 150, 360, 150); g.strokeRect(W / 2 - 180, fy + 20, 360, 150)
  const { slotsFor } = await import('../features/compo/formations')
  for (const s of slotsFor(o.formation)) {
    const x = fx + (s.x / 100) * fw, y = fy + 40 + (s.y / 100) * (fh - 80)
    cercle(g, x, y, 46, C.rose); cercle(g, x, y, 40, C.ink)
    g.fillStyle = C.creme; g.font = display(30, 700); g.fillText(s.label, x, y + 11)
    const nom = (o.names.get(o.placements[s.id] ?? '') ?? '—').split(/\s+/)[0]
    g.font = '700 34px "Inter Variable", sans-serif'
    const w = g.measureText(nom).width + 28
    g.fillStyle = 'rgba(14,23,41,0.85)'; g.beginPath(); g.roundRect(x - w / 2, y + 54, w, 50, 25); g.fill()
    g.fillStyle = C.creme; g.fillText(nom, x, y + 90)
  }
  const bas = await bandeauSponsors(g, sponsors)
  if (o.remplacantes.length) {
    g.fillStyle = C.rose; g.font = display(44, 700); g.fillText('REMPLAÇANTES', W / 2, 1515)
    const txt = o.remplacantes.map((r) => r.split(/\s+/)[0]).join(' · ')
    let s = 40; do { g.font = `600 ${s}px "Inter Variable", sans-serif`; s -= 2 } while (g.measureText(txt).width > W - 140 && s > 24)
    g.fillStyle = C.creme; g.fillText(txt, W / 2, 1572)
  }
  g.fillStyle = C.creme; g.font = display(56, 700); g.fillText('ALLEZ SIMENCOURT !', W / 2, bas ? 1675 : 1740)
  g.fillStyle = C.mist; g.font = '600 32px "Inter Variable", sans-serif'; g.fillText('@simencourt_feminin', W / 2, bas ? 1735 : 1840)
  return c
}

/** Bandeau des logos sponsors en bas de l'affiche. Renvoie la hauteur prise. */
async function bandeauSponsors(g: CanvasRenderingContext2D, urls: string[]): Promise<number> {
  const imgs = (await Promise.all(urls.slice(0, 5).map((u) => new Promise<HTMLImageElement | null>((r) => {
    const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = u
  })))).filter((i): i is HTMLImageElement => !!i)
  if (!imgs.length) return 0
  const h = 110, y = H - h - 40, gap = 24, w = Math.min(200, (W - 120 - gap * (imgs.length - 1)) / imgs.length)
  let x = (W - (w * imgs.length + gap * (imgs.length - 1))) / 2
  g.fillStyle = 'rgba(244,240,234,0.95)'
  for (const i of imgs) {
    g.beginPath(); g.roundRect(x, y, w, h, 20); g.fill()
    const r = Math.min((w - 24) / i.width, (h - 24) / i.height)
    g.drawImage(i, x + (w - i.width * r) / 2, y + (h - i.height * r) / 2, i.width * r, i.height * r)
    x += w + gap
  }
  return h + 50
}

export async function dessinerAfficheMvp(m: InfosMvp, sponsors: string[] = []): Promise<HTMLCanvasElement> {
  const { c, g, logo } = await prepare()
  const t = mvpTextes(m)
  logoRond(g, logo, W / 2 - 70, 140, 140)
  g.fillStyle = C.rose; g.font = display(80); g.fillText('🏅 ' + t.titre, W / 2, 400)
  // Grand médaillon avec le numéro
  const halo = g.createRadialGradient(W / 2, 760, 60, W / 2, 760, 330); halo.addColorStop(0, 'rgba(224,69,123,0.55)'); halo.addColorStop(1, 'rgba(224,69,123,0)')
  g.fillStyle = halo; g.fillRect(0, 420, W, 680)
  cercle(g, W / 2, 760, 250, C.rose)
  cercle(g, W / 2, 760, 228, C.ink)
  g.fillStyle = C.creme; g.font = display(t.badge.length > 2 ? 200 : 300); g.fillText(t.badge, W / 2, t.badge.length > 2 ? 830 : 865)
  g.fillStyle = C.creme; fitText(g, t.prenom, W - 140, 190); g.fillText(t.prenom, W / 2, 1210)
  if (t.nom) { g.fillStyle = C.mist; fitText(g, t.nom, W - 160, 110, 700); g.fillText(t.nom, W / 2, 1320) }
  if (t.ligne) { g.fillStyle = C.rose; g.font = display(56, 700); g.fillText(t.ligne, W / 2, 1410) }
  if (t.stats.length) {
    g.fillStyle = C.creme; g.font = display(84); g.fillText(t.stats.join('  ·  '), W / 2, 1530)
  }
  const bas = await bandeauSponsors(g, sponsors)
  g.fillStyle = C.mist; g.font = '600 38px "Inter Variable", sans-serif'; g.fillText(t.pied, W / 2, t.stats.length ? 1625 : 1540)
  g.fillStyle = C.mist; g.font = '600 32px "Inter Variable", sans-serif'; g.fillText('@simencourt_feminin', W / 2, 1850 - bas)
  return c
}

/** Partage l'image (story Instagram, TikTok, WhatsApp…) ou la télécharge si le partage n'est pas possible. */
export async function partagerCanvas(c: HTMLCanvasElement, fichier: string, titre: string): Promise<void> {
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'))
  const file = new File([blob], fichier, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: titre }); return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fichier; a.click()
}
