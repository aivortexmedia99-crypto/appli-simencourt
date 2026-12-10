import { appliquer, envoyer, fileAttente, mettreEnFile, viderFile, type Op } from './offline'
import type { Action, Sheet } from './logic'

const sheet: Sheet = { event_id: 'e1', status: 'premiere', period_started_at: '2026-12-13T14:00:00Z', duree: 90, comp_match_id: null }
const act = (id: string, minute: number): Action => ({ id, event_id: 'e1', side: 'nous', kind: 'but', minute, member_id: 'j1', assist_member_id: null, member_out_id: null, opp_number: null, opp_name: null, created_at: '2026-12-13T14:' + String(minute).padStart(2, '0') + ':00Z' })
const reseau = () => Object.assign(new Error('TypeError: Failed to fetch'), { reseau: true })

beforeEach(() => localStorage.clear())

test('les actions en attente s’ajoutent au déroulé, la mi-temps s’applique', () => {
  const ops: Op[] = [
    { type: 'ajout', action: act('a2', 20) },
    { type: 'suppression', id: 'a1' },
    { type: 'statut', status: 'mi_temps', at: '2026-12-13T14:46:00Z' },
  ]
  const r = appliquer({ sheet, actions: [act('a1', 10)] }, ops)
  expect(r.actions.map((a) => a.id)).toEqual(['a2'])
  expect(r.sheet.status).toBe('mi_temps')
})

test('une reprise garde l’heure réelle du coup d’envoi, pas celle de l’envoi', () => {
  const r = appliquer({ sheet, actions: [] }, [{ type: 'statut', status: 'seconde', at: '2026-12-13T15:01:00Z' }])
  expect(r.sheet.period_started_at).toBe('2026-12-13T15:01:00Z')
})

test('la file survit à la fermeture de l’appli', () => {
  mettreEnFile('e1', { type: 'ajout', action: act('a2', 20) })
  expect(fileAttente('e1')).toHaveLength(1)
  viderFile('e1')
  expect(fileAttente('e1')).toEqual([])
})

test('sans réseau, rien n’est perdu ; au retour, tout part dans l’ordre', async () => {
  mettreEnFile('e1', { type: 'ajout', action: act('a2', 20) })
  mettreEnFile('e1', { type: 'statut', status: 'mi_temps', at: '2026-12-13T14:46:00Z' })
  const appels: string[] = []
  const hs = { ajout: vi.fn(async () => { throw reseau() }), suppression: vi.fn(), statut: vi.fn(), terminer: vi.fn() }
  expect(await envoyer('e1', hs)).toEqual({ restantes: 2, rejetees: 0 })
  const ok = { ajout: vi.fn(async () => { appels.push('ajout') }), suppression: vi.fn(), statut: vi.fn(async () => { appels.push('statut') }), terminer: vi.fn() }
  expect(await envoyer('e1', ok)).toEqual({ restantes: 0, rejetees: 0 })
  expect(appels).toEqual(['ajout', 'statut'])
})

test('une action refusée par le serveur est écartée sans bloquer la suite', async () => {
  mettreEnFile('e1', { type: 'suppression', id: 'zz' })
  mettreEnFile('e1', { type: 'ajout', action: act('a3', 30) })
  const api = { ajout: vi.fn(async () => {}), suppression: vi.fn(async () => { throw new Error('permission denied') }), statut: vi.fn(), terminer: vi.fn() }
  expect(await envoyer('e1', api)).toEqual({ restantes: 0, rejetees: 1 })
  expect(api.ajout).toHaveBeenCalled()
})
