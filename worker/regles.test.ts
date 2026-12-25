import { expect, test } from 'vitest'
// @ts-expect-error module JavaScript du serveur Cloudflare
import { appliquer, interroger, verifier, vide, vue } from './regles.js'
const base = () => ({ ...vide(),
  teams: [{ id: 't1', name: 'A' }, { id: 't2', name: 'B' }],
  members: [['c', 't1', 'coach'], ['j', 't1', 'joueuse'], ['k', 't1', 'joueuse'], ['p', 't1', 'parent'], ['a', 't1', 'arbitre'], ['x', 't2', 'coach']].map(([u, t, r]) => ({ id: 'm-' + u, user_id: u, team_id: t, role: r, display_name: u, email: 'empreinte' })),
  events: [{ id: 'e1', team_id: 't1', starts_at: '2030-01-01T10:00:00Z' }, { id: 'e0', team_id: 't1', starts_at: '2020-01-01T10:00:00Z' }, { id: 'e2', team_id: 't2', starts_at: '2030-01-01T10:00:00Z' }],
  convocations: [{ id: 'cj', event_id: 'e1', member_id: 'm-j', status: 'en_attente' }, { id: 'cv', event_id: 'e0', member_id: 'm-j', status: 'en_attente' }, { id: 'c2', event_id: 'e2', member_id: 'm-x', status: 'en_attente' }],
  messages: ['annonces', 'equipe', 'joueuses', 'staff'].map((ch) => ({ id: 'g-' + ch, team_id: 't1', channel: ch, author_member_id: 'm-c', body: ch, created_at: '2026-01-01T00:00:00Z', deleted_at: null })),
  message_reactions: [{ message_id: 'g-staff', member_id: 'm-c', emoji: '👍' }], competitions: [{ id: 'k1', team_id: 't1' }], comp_teams: [{ id: 'h', competition_id: 'k1', name: 'H', is_us: true }, { id: 'w', competition_id: 'k1', name: 'W', is_us: false }],
  comp_matches: [{ id: 'z', competition_id: 'k1', home_id: 'h', away_id: 'w', home_score: null }] })
const canaux = (u: string | null) => interroger(vue(base(), u), 'messages', new URLSearchParams('select=channel')).map((m: { channel: string }) => m.channel)

test('chaque rôle ne lit que ses salons', () => {
  expect(canaux('c')).toEqual(['annonces', 'equipe', 'joueuses', 'staff']); expect(canaux('a')).toHaveLength(4)
  expect(canaux('j')).toEqual(['annonces', 'equipe', 'joueuses']); expect(canaux('p')).toEqual(['annonces', 'equipe'])
  expect(canaux('x')).toEqual([]); expect(canaux('inconnu')).toEqual([]); expect(canaux(null)).toEqual([])
})
test('rien ne passe d’une équipe à l’autre, et les empreintes d’e-mail ne sortent jamais', () => {
  for (const t of ['teams', 'members_public', 'events', 'convocations', 'competitions', 'comp_teams', 'comp_matches']) {
    const l = interroger(vue(base(), 'x'), t, new URLSearchParams('select=*')); expect(JSON.stringify(l)).not.toMatch(/t1|k1|e1/); expect(interroger(vue(base(), 'inconnu'), t, new URLSearchParams())).toEqual([])
    expect(JSON.stringify(interroger(vue(base(), 'c'), t, new URLSearchParams()))).not.toContain('empreinte')
  }
  expect(interroger(vue(base(), 'j'), 'message_reactions', new URLSearchParams())).toEqual([])
})
test('écriture dans les salons', () => {
  const e = (u: string, channel: string, team_id = 't1') => !!verifier(base(), u, { type: 'message', id: 'n', team_id, channel, body: 'a' })
  expect(e('j', 'annonces')).toBe(false); expect(e('c', 'annonces')).toBe(true); expect(e('p', 'equipe')).toBe(true); expect(e('p', 'joueuses')).toBe(false)
  expect(e('j', 'staff')).toBe(false); expect(e('x', 'equipe')).toBe(false); expect(e('c', 'toto')).toBe(false)
})
test('réponse aux convocations : la sienne, avant le début ; le coach toujours', () => {
  const r = (u: string, id: string, status = 'presente') => !!verifier(base(), u, { type: 'reponse', id, status })
  expect(r('j', 'cj')).toBe(true); expect(r('k', 'cj')).toBe(false); expect(r('j', 'cv')).toBe(false); expect(r('c', 'cv')).toBe(true); expect(r('x', 'cj')).toBe(false); expect(r('j', 'cj', 'pirate')).toBe(false)
})
test('retirer un message : le sien, ou le coach', () => {
  const b = base(); b.messages.push({ id: 'gj', team_id: 't1', channel: 'equipe', author_member_id: 'm-j', body: '', created_at: '2026-01-01T00:00:00Z', deleted_at: null })
  const r = (u: string, id: string) => !!verifier(b, u, { type: 'retrait', id }); expect(r('j', 'gj')).toBe(true); expect(r('k', 'gj')).toBe(false); expect(r('c', 'gj')).toBe(true); expect(r('j', 'g-equipe')).toBe(false)
  expect(verifier(b, 'p', { type: 'reaction', message_id: 'g-staff', emoji: '👍' })).toBeNull()
})
test('jointures, filtres, et refus de ce qui n’est pas prévu', () => {
  const v = vue(base(), 'j'), q = (t: string, s: string) => interroger(v, t, new URLSearchParams(s))
  expect(q('comp_matches', 'select=id,home:home_id(name,is_us),away:away_id(name)&competitions.team_id=eq.t1&home_score=is.null')).toEqual([{ id: 'z', home: { name: 'H', is_us: true }, away: { name: 'W' } }])
  expect(q('events', 'select=id&starts_at=gte.2029-01-01T00:00:00.000Z&team_id=eq.t1')).toEqual([{ id: 'e1' }])
  expect(q('members_public', 'select=id&id=in.(m-j,m-x)')).toEqual([{ id: 'm-j' }])
  for (const s of ['select=id,members(email)', 'or=(id.eq.1)', 'id=like.*']) expect(() => q('events', s)).toThrow()
  expect(() => q('emergency_contacts', '')).toThrow()
  const b = base(); appliquer(b, verifier(b, 'j', { type: 'reponse', id: 'cj', status: 'absente' }), '2026-01-01'); expect(b.convocations[0].status).toBe('absente')
})
