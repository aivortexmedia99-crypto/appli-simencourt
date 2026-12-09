import { score, currentMinute, computeStats, type Action, type Sheet, type Lineup } from './logic'

const a = (p: Partial<Action>): Action => ({ id: Math.random().toString(), event_id: 'e1', side: 'nous', kind: 'but', minute: 1,
  member_id: null, assist_member_id: null, member_out_id: null, opp_number: null, opp_name: null, created_at: '', ...p })

test('score : buts de chaque côté, les cartons ne comptent pas', () => {
  expect(score([a({}), a({ side: 'adverse' }), a({}), a({ kind: 'jaune' })])).toEqual({ nous: 2, adverse: 1 })
})

test('chrono : 1re mi-temps, 2e mi-temps, mi-temps, terminé', () => {
  const base: Sheet = { event_id: 'e1', status: 'premiere', period_started_at: '2026-12-13T09:00:00Z', duree: 80, comp_match_id: null }
  expect(currentMinute(base, new Date('2026-12-13T09:00:10Z'))).toBe(1)
  expect(currentMinute(base, new Date('2026-12-13T09:12:30Z'))).toBe(13)
  expect(currentMinute({ ...base, status: 'seconde', period_started_at: '2026-12-13T10:00:00Z' }, new Date('2026-12-13T10:05:00Z'))).toBe(46)
  expect(currentMinute({ ...base, status: 'mi_temps' }, new Date())).toBe(40)
  expect(currentMinute({ ...base, status: 'termine' }, new Date())).toBe(80)
  expect(currentMinute({ ...base, status: 'avant' }, new Date())).toBe(0)
})

test('stats : matchs, minutes (titulaire, remplaçante, sortie), buts, passes, cartons', () => {
  const sheets: Sheet[] = [{ event_id: 'e1', status: 'termine', period_started_at: null, duree: 80, comp_match_id: null }]
  const lineup: Lineup[] = [
    { event_id: 'e1', member_id: 'lea', titulaire: true },
    { event_id: 'e1', member_id: 'chloe', titulaire: true },
    { event_id: 'e1', member_id: 'ines', titulaire: false },
    { event_id: 'e1', member_id: 'sara', titulaire: false },
  ]
  const actions = [
    a({ kind: 'but', member_id: 'lea', assist_member_id: 'chloe', minute: 10 }),
    a({ kind: 'changement', member_id: 'ines', member_out_id: 'chloe', minute: 60 }),
    a({ kind: 'but', member_id: 'ines', minute: 70 }),
    a({ kind: 'jaune', member_id: 'lea', minute: 75 }),
    a({ kind: 'but', side: 'adverse', minute: 78 }),
  ]
  const s = computeStats(sheets, lineup, actions)
  expect(s.get('lea')).toMatchObject({ matchs: 1, minutes: 80, buts: 1, passes: 0, jaunes: 1, rouges: 0 })
  expect(s.get('chloe')).toMatchObject({ matchs: 1, minutes: 59, buts: 0, passes: 1 })
  expect(s.get('ines')).toMatchObject({ matchs: 1, minutes: 21, buts: 1 })
  expect(s.get('sara')).toMatchObject({ matchs: 0, minutes: 0 })
})

test('stats : carton rouge = sortie, matchs non terminés ignorés', () => {
  const sheets: Sheet[] = [
    { event_id: 'e1', status: 'termine', period_started_at: null, duree: 90, comp_match_id: null },
    { event_id: 'e2', status: 'premiere', period_started_at: null, duree: 90, comp_match_id: null },
  ]
  const lineup: Lineup[] = [{ event_id: 'e1', member_id: 'lea', titulaire: true }, { event_id: 'e2', member_id: 'lea', titulaire: true }]
  const s = computeStats(sheets, lineup, [a({ kind: 'rouge', member_id: 'lea', minute: 30 }), a({ event_id: 'e2', member_id: 'lea' })])
  expect(s.get('lea')).toMatchObject({ matchs: 1, minutes: 29, rouges: 1, buts: 0 })
})
