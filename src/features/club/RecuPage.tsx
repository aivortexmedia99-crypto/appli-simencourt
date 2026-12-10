import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Printer } from 'lucide-react'
import { Empty, Loading, PageHeader } from '../../ui/PageHeader'
import { getRecu, type Recu } from './api'

const METHODES: Record<string, string> = { especes: 'Espèces', cheque: 'Chèque', virement: 'Virement', helloasso: 'HelloAsso (en ligne)', autre: 'Autre' }
const euros = (c: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(c / 100)
const date = (d: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d + 'T12:00:00'))

/** Reçu de cotisation, à imprimer ou enregistrer en PDF. */
export function RecuPage() {
  const { id = '' } = useParams()
  const [r, setR] = useState<Recu | null | undefined>(undefined)
  useEffect(() => { getRecu(id).then(setR).catch(() => setR(null)) }, [id])
  if (r === undefined) return <Loading />
  if (!r) return <><PageHeader title="Reçu" back="/cotisations" /><Empty>Reçu introuvable.</Empty></>
  const signataire = r.president ?? r.tresoriere
  return (
    <section className="space-y-5">
      <div className="print:hidden"><PageHeader title="Reçu" kicker="Cotisation" back="/cotisations" /></div>
      <article className="space-y-5 rounded-3xl bg-white p-7 text-[#1B2A4A] shadow-xl print:shadow-none">
        <header className="flex items-start justify-between gap-3 border-b border-[#1B2A4A]/15 pb-4">
          <div className="flex items-center gap-3">
            <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-full" />
            <div><p className="font-bold">{r.club}</p><p className="text-xs opacity-70">Association sportive</p></div>
          </div>
          <div className="text-right"><p className="text-xs uppercase tracking-wide opacity-70">Reçu n°</p><p className="font-mono font-bold">{r.numero}</p></div>
        </header>
        <h2 className="text-center text-2xl font-bold">Reçu de cotisation{r.saison ? ` ${r.saison}` : ''}</h2>
        <p className="leading-relaxed">{`Le club ${r.club} certifie avoir reçu de ${r.joueuse} la somme de `}<b>{euros(r.montant_cents)}</b>{` au titre de la cotisation${r.saison ? ` de la saison ${r.saison}` : ''}.`}</p>
        <dl className="grid grid-cols-2 gap-y-2 text-sm">
          <dt className="opacity-70">Date du paiement</dt><dd className="text-right font-semibold">{date(r.paid_on)}</dd>
          <dt className="opacity-70">Moyen de paiement</dt><dd className="text-right font-semibold">{METHODES[r.methode] ?? r.methode}</dd>
          <dt className="opacity-70">Montant</dt><dd className="text-right font-semibold">{euros(r.montant_cents)}</dd>
        </dl>
        <footer className="flex items-end justify-between gap-3 border-t border-[#1B2A4A]/15 pt-4 text-sm">
          <p className="opacity-70">{`Fait le ${date(new Date().toISOString().slice(0, 10))}`}</p>
          {signataire && <p className="text-right">Pour le club,<br /><b>{signataire}</b><br /><span className="opacity-70">{r.president ? 'Président(e)' : 'Trésorier(e)'}</span></p>}
        </footer>
      </article>
      <button className="btn-primary w-full print:hidden" onClick={() => window.print()}><Printer size={18} />Imprimer ou enregistrer en PDF</button>
      <p className="px-1 text-xs text-mist print:hidden">Utile pour un comité d’entreprise, une mutuelle ou le Pass’Sport.</p>
    </section>
  )
}
