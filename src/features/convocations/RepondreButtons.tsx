import { STATUS_LABELS, type Status } from './format'

const ORDER = ['presente', 'absente', 'incertaine'] as const
const ON: Record<(typeof ORDER)[number], string> = { presente: 'bg-emerald-500', absente: 'bg-rose', incertaine: 'bg-amber-500' }

export function RepondreButtons({ status, onChoose, disabled }: { status: Status; onChoose: (s: Status) => void; disabled?: boolean }) {
  return (
    <div className="flex gap-2">
      {ORDER.map((s) => (
        <button key={s} type="button" disabled={disabled} aria-pressed={status === s} onClick={() => onChoose(s)}
          className={`flex-1 rounded-xl py-3 font-semibold disabled:opacity-60 ${status === s ? ON[s] : 'bg-white/10'}`}>
          {STATUS_LABELS[s]}
        </button>
      ))}
    </div>
  )
}
