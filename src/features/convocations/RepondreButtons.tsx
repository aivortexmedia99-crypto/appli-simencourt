import { vibrer } from '../../lib/haptique'
import { Check, HelpCircle, X } from 'lucide-react'
import { STATUS_LABELS, type Status } from './format'

const ORDER = ['presente', 'absente', 'incertaine'] as const
const ON: Record<(typeof ORDER)[number], string> = { presente: 'bg-win text-ink ring-win', absente: 'bg-loss text-white ring-loss', incertaine: 'bg-draw text-ink ring-draw' }
const ICON = { presente: Check, absente: X, incertaine: HelpCircle }

export function RepondreButtons({ status, onChoose, disabled }: { status: Status; onChoose: (s: Status) => void; disabled?: boolean }) {
  return (
    <div className="flex gap-2">
      {ORDER.map((s) => (
        <button key={s} type="button" disabled={disabled} aria-pressed={status === s} onClick={() => { vibrer('succes'); onChoose(s) }}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-semibold ring-1 ring-inset transition-all duration-200 active:scale-[0.97] disabled:opacity-60 ${status === s ? ON[s] : 'bg-white/[0.05] text-white/85 ring-line hover:bg-white/[0.1]'}`}>
          {(() => { const I = ICON[s]; return <I size={16} strokeWidth={2.5} aria-hidden /> })()}{STATUS_LABELS[s]}
        </button>
      ))}
    </div>
  )
}
