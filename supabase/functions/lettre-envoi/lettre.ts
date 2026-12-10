// Construction des envois de la lettre aux supporters (API transactionnelle de Brevo).
// Une « version » par abonné : chacun reçoit son propre lien de désinscription.
export type Lettre = { sujet: string; contenu: string; club: string }
export type Abonne = { email: string; jeton: string }
export type Expediteur = { name: string; email: string }
type Version = { to: { email: string }[]; htmlContent: string; textContent: string }
export type Envoi = { sender: Expediteur; subject: string; htmlContent: string; textContent: string; messageVersions: Version[] }

const echapper = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const PAR_APPEL = 500

export function construireEnvois(l: Lettre, abonnes: Abonne[], appUrl: string, sender: Expediteur): Envoi[] {
  const paragraphes = l.contenu.trim().split(/\n{2,}/).map((p) => `<p>${echapper(p).replace(/\n/g, '<br>')}</p>`).join('')
  const html = (desabo: string) => `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1B2A4A;font-size:16px;line-height:1.5">`
    + `<h1 style="font-size:22px">${echapper(l.club)}</h1>${paragraphes}`
    + `<hr style="border:none;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#777">Tu reçois cette lettre car tu t’es inscrit·e sur la page supporters. `
    + `<a href="${desabo}">Se désinscrire</a></p></div>`
  const texte = (desabo: string) => `${l.club}\n\n${l.contenu.trim()}\n\n—\nSe désinscrire : ${desabo}`
  const versions = abonnes.map((a) => {
    const desabo = `${appUrl}/desabonner/${a.jeton}`
    return { to: [{ email: a.email }], htmlContent: html(desabo), textContent: texte(desabo) }
  })
  const envois: Envoi[] = []
  for (let i = 0; i < versions.length; i += PAR_APPEL) {
    envois.push({ sender, subject: l.sujet, htmlContent: html(`${appUrl}/desabonner`), textContent: texte(`${appUrl}/desabonner`), messageVersions: versions.slice(i, i + PAR_APPEL) })
  }
  return envois
}
