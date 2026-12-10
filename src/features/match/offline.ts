import type { Action, Sheet, SheetStatus } from './logic'

/** Feuille de match hors connexion : chaque geste est mis en file sur le téléphone puis envoyé dès que le réseau revient. */
export type Op =
  | { type: 'ajout'; action: Action }
  | { type: 'suppression'; id: string }
  | { type: 'statut'; status: SheetStatus; at: string }
  | { type: 'terminer' }

export type Envoi = {
  ajout: (a: Action) => Promise<void>
  suppression: (id: string) => Promise<void>
  statut: (status: SheetStatus, at: string) => Promise<void>
  terminer: () => Promise<void>
}

const cle = (eventId: string) => 'feuille-file-' + eventId
const lire = <T,>(k: string, defaut: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : defaut } catch { return defaut } }
const ecrire = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* stockage plein ou bloqué */ } }

export const fileAttente = (eventId: string): Op[] => lire<Op[]>(cle(eventId), [])
export const mettreEnFile = (eventId: string, op: Op) => ecrire(cle(eventId), [...fileAttente(eventId), op])
export const viderFile = (eventId: string) => { try { localStorage.removeItem(cle(eventId)) } catch { /* rien */ } }

/** Dernier état connu de la feuille, pour l'ouvrir même sans réseau. */
export const lireCopie = <T,>(eventId: string): T | null => lire<T | null>('feuille-copie-' + eventId, null)
export const garderCopie = (eventId: string, v: unknown) => ecrire('feuille-copie-' + eventId, v)

/** Erreur de réseau (pas de connexion) plutôt que refus du serveur. */
export function estErreurReseau(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  const m = String((e as { message?: string })?.message ?? e)
  return (e as { reseau?: boolean })?.reseau === true || /Failed to fetch|NetworkError|Load failed|network|fetch/i.test(m)
}

/** Applique les gestes pas encore envoyés à l'état reçu du serveur. */
export function appliquer(s: { sheet: Sheet; actions: Action[] }, ops: Op[]): { sheet: Sheet; actions: Action[] } {
  let sheet = s.sheet
  let actions = s.actions
  for (const op of ops) {
    if (op.type === 'ajout' && !actions.some((a) => a.id === op.action.id)) actions = [...actions, op.action]
    if (op.type === 'suppression') actions = actions.filter((a) => a.id !== op.id)
    if (op.type === 'statut') sheet = { ...sheet, status: op.status, period_started_at: op.status === 'premiere' || op.status === 'seconde' ? op.at : sheet.period_started_at }
    if (op.type === 'terminer') sheet = { ...sheet, status: 'termine' }
  }
  return { sheet, actions }
}

/** Envoie la file dans l'ordre. S'arrête au premier souci de réseau ; un refus du serveur est écarté. */
export async function envoyer(eventId: string, api: Envoi): Promise<{ restantes: number; rejetees: number }> {
  const ops = fileAttente(eventId)
  let rejetees = 0
  let i = 0
  for (; i < ops.length; i++) {
    const op = ops[i]
    try {
      if (op.type === 'ajout') await api.ajout(op.action)
      if (op.type === 'suppression') await api.suppression(op.id)
      if (op.type === 'statut') await api.statut(op.status, op.at)
      if (op.type === 'terminer') await api.terminer()
    } catch (e) {
      if (estErreurReseau(e)) break
      rejetees++
    }
  }
  const reste = ops.slice(i)
  if (reste.length) ecrire(cle(eventId), reste); else viderFile(eventId)
  return { restantes: reste.length, rejetees }
}
