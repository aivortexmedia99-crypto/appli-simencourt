import { appliquerTheme, choisirTheme, themeChoisi } from './theme'

const media = (clair: boolean) => { window.matchMedia = vi.fn((q: string) => ({ matches: q.includes('light') ? clair : !clair, media: q, addEventListener() {}, removeEventListener() {} })) as any }
beforeEach(() => { localStorage.clear(); document.documentElement.className = ''; document.head.innerHTML = '<meta name="theme-color" content="#0E1729">' })

test('sombre par défaut, clair si choisi, et retenu', () => {
  media(false)
  appliquerTheme()
  expect(document.documentElement.classList.contains('clair')).toBe(false)
  choisirTheme('clair')
  expect(document.documentElement.classList.contains('clair')).toBe(true)
  expect(document.querySelector('meta[name="theme-color"]')!.getAttribute('content')).toBe('#F3EFE9')
  expect(themeChoisi()).toBe('clair')
})

test('« auto » suit le réglage du téléphone', () => {
  media(true)
  choisirTheme('auto')
  expect(document.documentElement.classList.contains('clair')).toBe(true)
})
