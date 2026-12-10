import { useState } from 'react'
import { Moon, Smartphone, Sun } from 'lucide-react'
import { choisirTheme, themeChoisi, type Theme } from '../../lib/theme'
import { activerVibrations, vibrationsActives } from '../../lib/haptique'

const CHOIX: [Theme, string, typeof Sun][] = [['sombre', 'Sombre', Moon], ['clair', 'Clair', Sun], ['auto', 'Comme le téléphone', Smartphone]]

/** Réglage de l'apparence, retenu sur ce téléphone. */
export function Apparence() {
  const [t, setT] = useState<Theme>(themeChoisi())
  const [vib, setVib] = useState(vibrationsActives())
  return (
    <div className="card space-y-3">
      <p className="display text-xl">Apparence</p>
      <div role="radiogroup" aria-label="Apparence" className="grid grid-cols-3 gap-1 rounded-2xl bg-ink/60 p-1 ring-1 ring-inset ring-line">
        {CHOIX.map(([v, l, Icon]) => (
          <button key={v} role="radio" aria-checked={t === v} onClick={() => { choisirTheme(v); setT(v) }}
            className={`flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-semibold transition-all duration-200 ${t === v ? 'bg-rose text-white' : 'text-mist hover:text-white'}`}>
            <Icon size={18} />{l}
          </button>
        ))}
      </div>
      <p className="text-xs text-mist">Le mode clair se lit mieux en plein soleil au bord du terrain.</p>
      <label className="flex items-center justify-between pt-1">
        <span>Vibrations</span>
        <input type="checkbox" className="switch" aria-label="Vibrations" checked={vib} onChange={(e) => { activerVibrations(e.target.checked); setVib(e.target.checked) }} />
      </label>
    </div>
  )
}
