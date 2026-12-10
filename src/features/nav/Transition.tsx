import { useLocation, useNavigationType } from 'react-router'

/** Glissement de page : vers la gauche quand on avance, vers la droite quand on revient (bouton retour). */
export function Transition({ children }: { children: React.ReactNode }) {
  const sens = useNavigationType() === 'POP' ? 'retour' : 'avance'
  const { pathname } = useLocation()
  return <div key={pathname} data-transition={sens} className={sens === 'retour' ? 'page-retour' : 'page-avance'}>{children}</div>
}
