export type Role = 'coach' | 'arbitre' | 'joueuse' | 'parent'
export type Action = 'gerer_evenements' | 'convoquer' | 'inviter' | 'repondre_convocation' | 'voir_telephones'

// Miroir des règles de la base (RLS) : sert seulement à afficher ou cacher les boutons.
const RULES: Record<Action, Role[]> = {
  gerer_evenements: ['coach'],
  convoquer: ['coach'],
  inviter: ['coach'],
  repondre_convocation: ['joueuse', 'arbitre'],
  voir_telephones: ['coach'],
}

export function can(role: Role, action: Action): boolean {
  return RULES[action].includes(role)
}

export const ROLE_LABELS: Record<Role, string> = {
  coach: 'Coach / Dirigeant', arbitre: 'Arbitre', joueuse: 'Joueuse', parent: 'Parent',
}
