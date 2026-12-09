import sys, asyncio
from playwright.async_api import async_playwright
out = sys.argv[1]
pages = sys.argv[2:] or ['/', '/calendrier', '/evenement/fc6a5369-681f-4fdc-8a66-a323f418161e', '/messages', '/messages/equipe', '/classement', '/match/fc6a5369-681f-4fdc-8a66-a323f418161e', '/match/2c59136c-ce15-4286-8ce9-dd66041e0a83', '/equipe', '/compo/fc6a5369-681f-4fdc-8a66-a323f418161e', '/cotisations', '/sondages', '/photos', '/membres', '/stats', '/reglages', '/connexion']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='fr-FR', timezone_id='Europe/Paris')
        pg = await ctx.new_page()
        errs = []
        cur = ['']
        pg.on('pageerror', lambda e: errs.append(cur[0] + ': ' + str(e)))
        for path in pages:
            cur[0] = path
            await pg.goto('http://localhost:5199' + path, wait_until='networkidle')
            await pg.wait_for_timeout(600)
            name = (path.strip('/').replace('/', '_')[:12] + ('_' + path[-4:] if len(path) > 20 else '')) or 'accueil'
            await pg.screenshot(path=f'{out}/{name}.png', full_page=True)
        print('erreurs:', errs)
        await b.close()
asyncio.run(main())
