import { useCallback, useEffect, useState } from 'react'
import { CalendarOff, X } from 'lucide-react'
import { useSession } from '../auth/AuthProvider'
import * as api from './api'
import { MOTIFS, absenceLabel } from './format'

/** Mes absences longues : pendant la période, l'appli répond « absente » à ma place. */
export function AbsencesPanel() {
  const { member } = useSession()
  const [list, setList] = useState<api.Absence[]>([])
  const [form, setForm] = useState(false)
  const [motif, setMotif] = useState<api.Motif>('blessure')
  const [du, setDu] = useState('')
  const [au, setAu] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const reload = useCallback(() => { if (member) api.listMesAbsences(member.id).then(setList) }, [member])
  useEffect(reload, [reload])
  if (!member || member.role === 'parent') return null

  return (
    <div className="card space-y-3">
      <p className="display flex items-center gap-2 text-xl"><CalendarOff size={20} className="text-rose" />Mes absences</p>
      <p className="text-xs text-mist">Blessée ou en vacances ? Pendant la période, l'appli répond « absente » à tes convocations et prévient le coach.</p>
      {list.length > 0 && (
        <ul className="space-y-2">
          {list.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 rounded-2xl bg-ink/50 px-4 py-3 text-sm ring-1 ring-inset ring-line">
              <span>{absenceLabel(a)}</span>
              <button aria-label="Supprimer l’absence" className="rounded-full p-1.5 text-mist hover:bg-white/10 hover:text-white"
                onClick={async () => { await api.deleteAbsence(a.id); reload() }}><X size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      {!form ? (
        <button className="btn-ghost w-full" onClick={() => setForm(true)}>Déclarer une absence</button>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-1 rounded-2xl bg-ink/60 p-1 ring-1 ring-inset ring-line">
            {MOTIFS.map(([v, l]) => (
              <button key={v} type="button" aria-pressed={motif === v} onClick={() => setMotif(v)}
                className={`flex-1 rounded-xl py-2 text-sm font-semibold transition-all duration-200 ${motif === v ? 'bg-rose text-white' : 'text-mist hover:text-white'}`}>{l}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="label">Du<input type="date" className="input mt-1.5" value={du} onChange={(e) => setDu(e.target.value)} /></label>
            <label className="label">Au<input type="date" className="input mt-1.5" value={au} onChange={(e) => setAu(e.target.value)} /></label>
          </div>
          {err && <p role="alert" className="text-sm text-rose">{err}</p>}
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setForm(false)}>Annuler</button>
            <button className="btn-primary flex-1" onClick={async () => {
              if (!du || !au || au < du) { setErr('Indique une période valide'); return }
              try {
                await api.addAbsence({ team_id: member.team_id, member_id: member.id, starts_on: du, ends_on: au, motif, note: null })
                setForm(false); setDu(''); setAu(''); setErr(null); reload()
              } catch { setErr("L'enregistrement a échoué, réessaie.") }
            }}>Enregistrer l’absence</button>
          </div>
        </div>
      )}
    </div>
  )
}
