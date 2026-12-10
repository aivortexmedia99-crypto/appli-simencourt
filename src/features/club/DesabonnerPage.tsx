import { useState } from 'react'
import { useParams } from 'react-router'
import { seDesabonner } from './api'

/** Lien de désinscription de la lettre aux supporters (sans compte). */
export function DesabonnerPage() {
  const { jeton = '' } = useParams()
  const [etat, setEtat] = useState<'question' | 'fait' | 'erreur'>('question')
  return (
    <section className="card mx-auto mt-10 max-w-md space-y-4 text-center">
      <p className="display text-3xl">Lettre aux supporters</p>
      {etat === 'fait' ? <p>C’est fait : tu ne recevras plus de lettre. Merci de nous avoir suivis 💜</p> : (
        <>
          <p className="text-white/85">Tu ne veux plus recevoir les nouvelles du Simencourt Féminin FC par e-mail ?</p>
          {etat === 'erreur' && <p role="alert" className="text-sm text-rose">Ça n’a pas marché, réessaie.</p>}
          <button className="btn-primary w-full" onClick={async () => { try { await seDesabonner(jeton); setEtat('fait') } catch { setEtat('erreur') } }}>Me désinscrire</button>
        </>
      )}
    </section>
  )
}
