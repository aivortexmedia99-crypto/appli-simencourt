// Construction des e-mails de la lettre aux supporters (format de l'API « batch » de Resend).
export type Lettre = { sujet: string; contenu: string; club: string }
export type Abonne = { email: string; jeton: string }
export type Email = { from: string; to: string[]; subject: string; html: string; text: string; headers: Record<string, string> }

const echapper = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function construireLots(l: Lettre, abonnes: Abonne[], appUrl: string, from: string): Email[][] {
  const paragraphes = l.contenu.trim().split(/\n{2,}/).map((p) => `<p>${echapper(p).replace(/\n/g, '<br>')}</p>`).join('')
  const emails = abonnes.map((a) => {
    const desabo = `${appUrl}/desabonner/${a.jeton}`
    return {
      from, to: [a.email], subject: l.sujet,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1B2A4A;font-size:16px;line-height:1.5">`
        + `<h1 style="font-size:22px">${echapper(l.club)}</h1>${paragraphes}`
        + `<hr style="border:none;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#777">Tu reçois cette lettre car tu t’es inscrit·e sur la page supporters. `
        + `<a href="${desabo}">Se désinscrire</a></p></div>`,
      text: `${l.club}\n\n${l.contenu.trim()}\n\n—\nSe désinscrire : ${desabo}`,
      headers: { 'List-Unsubscribe': `<${desabo}>` },
    }
  })
  const lots: Email[][] = []
  for (let i = 0; i < emails.length; i += 100) lots.push(emails.slice(i, i + 100))
  return lots
}
