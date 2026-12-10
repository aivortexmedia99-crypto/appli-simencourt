# Repère les éléments qui débordent de l'écran ou de leur carte, sur plusieurs largeurs de téléphone.
import sys, asyncio, json
from playwright.async_api import async_playwright
PAGES = ['/', '/calendrier', '/evenement/fc6a5369-681f-4fdc-8a66-a323f418161e', '/messages', '/messages/equipe', '/classement',
  '/match/fc6a5369-681f-4fdc-8a66-a323f418161e', '/equipe', '/compo/fc6a5369-681f-4fdc-8a66-a323f418161e', '/cotisations', '/sondages',
  '/photos', '/membres', '/stats', '/reglages', '/bilan', '/tresorerie', '/stades', '/connexion', '/licences', '/materiel', '/tenues', '/sponsors', '/recrutement', '/club/simencourt-feminin', '/defis', '/livre-or', '/exercices', '/blessures', '/echauffement', '/signaler', '/signalements', '/cycle', '/parrainage', '/bienvenue', '/recu/x', '/actus', '/lettre', '/desabonner/11111111-2222-3333-4444-555555555555', '/quiz', '/objectifs', '/postes', '/confidentialite', '/reglages']
JS = r'''() => {
  const W = innerWidth, out = []
  const clip = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/hidden|clip|auto|scroll/.test(s.overflowX)) return p } return null }
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue
    const s = getComputedStyle(el); if (s.position === 'fixed' || s.visibility === 'hidden') continue
    let bad = r.right > W + 1 || r.left < -1
    const c = clip(el)
    if (!bad && c && !/auto|scroll/.test(getComputedStyle(c).overflowX)) { const cr = c.getBoundingClientRect(); bad = r.right > cr.right + 1 || r.left < cr.left - 1 }
    if (bad && el.children.length === 0 || bad && /BUTTON|A|INPUT|SELECT/.test(el.tagName))
      out.push(`${el.tagName.toLowerCase()} « ${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)} » → ${Math.round(r.right)}px`)
  }
  if (document.documentElement.scrollWidth > W) out.push('défilement horizontal de la page : ' + document.documentElement.scrollWidth)
  return [...new Set(out)].slice(0, 8)
}'''
async def main():
    role = sys.argv[1] if len(sys.argv) > 1 else 'coach'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w in (360, 412):
            ctx = await b.new_context(viewport={'width': w, 'height': 800}, locale='fr-FR', timezone_id='Europe/Paris')
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            for path in PAGES:
                await pg.goto(f'http://localhost:5199{path}?role={role}', wait_until='networkidle'); await pg.wait_for_timeout(500)
                r = await pg.evaluate(JS)
                if r: print(w, path, json.dumps(r, ensure_ascii=False))
            if errs: print(w, 'erreurs JS:', errs[:3])
            await ctx.close()
        await b.close()
asyncio.run(main())
