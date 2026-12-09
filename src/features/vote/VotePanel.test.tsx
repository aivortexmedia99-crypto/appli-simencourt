import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { withSession, memberOf } from '../../test/session'
import { VotePanel } from './VotePanel'
import * as api from './api'

vi.mock('./api', () => ({ monVote: vi.fn(), voter: vi.fn(), resultats: vi.fn() }))
const lineup = [{ id: 'm-joueuse', name: 'Moi' }, { id: 'zoe', name: 'Zoé' }, { id: 'ines', name: 'Inès' }]

test('pendant le vote : je vote pour une coéquipière (pas pour moi)', async () => {
  vi.mocked(api.monVote).mockResolvedValue({ voted_member_id: null, votantes: 2, ferme_le: new Date(Date.now() + 3600_000).toISOString() })
  vi.mocked(api.resultats).mockResolvedValue([])
  vi.mocked(api.voter).mockResolvedValue(undefined)
  render(withSession(<VotePanel eventId="e1" lineup={lineup} />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('2 votes')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Voter pour Moi' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Voter pour Zoé' }))
  expect(api.voter).toHaveBeenCalledWith('e1', 'zoe')
})

test('après la clôture : la joueuse du match est affichée', async () => {
  vi.mocked(api.monVote).mockResolvedValue({ voted_member_id: 'zoe', votantes: 5, ferme_le: new Date(Date.now() - 3600_000).toISOString() })
  vi.mocked(api.resultats).mockResolvedValue([{ member_id: 'zoe', display_name: 'Zoé', votes: 4 }, { member_id: 'ines', display_name: 'Inès', votes: 1 }])
  render(withSession(<VotePanel eventId="e1" lineup={lineup} />, { member: memberOf('joueuse') }))
  expect(await screen.findByText('🏅 Joueuse du match : Zoé')).toBeInTheDocument()
  expect(screen.getByText('4 votes sur 5')).toBeInTheDocument()
})
