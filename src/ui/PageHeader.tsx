import { useVisuels } from '../features/visuels/VisuelsProvider'
import { Illustration } from './Illustration'
import { Link } from 'react-router'
import { ChevronLeft } from 'lucide-react'

/** En-tête de page : grand titre condensé, retour éventuel et action à droite. */
export function PageHeader({ title, kicker, back, action }: { title?: string; kicker?: string; back?: string | true; action?: React.ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-3">
      <div className="min-w-0">
        {back && (
          typeof back === 'string'
            ? <Link to={back} className="-ml-1 mb-2 inline-flex items-center gap-0.5 text-sm font-medium text-mist hover:text-white"><ChevronLeft size={18} />Retour</Link>
            : <button type="button" onClick={() => window.history.back()} className="-ml-1 mb-2 inline-flex items-center gap-0.5 text-sm font-medium text-mist hover:text-white"><ChevronLeft size={18} />Retour</button>
        )}
        {kicker && <p className="eyebrow mb-1">{kicker}</p>}
        {title && <h2 className="display text-[2.6rem]">{title}</h2>}
      </div>
      {action && <div className="shrink-0 pb-1">{action}</div>}
    </header>
  )
}

/** Titre de section, petit et espacé. */
export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 mt-2 flex items-baseline justify-between px-1">
      <h3 className="display text-xl tracking-wide text-white/90">{children}</h3>
      {action}
    </div>
  )
}

/** État vide ou chargement, centré et discret. */
export function Empty({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line px-6 py-10 text-center text-mist">
      {icon ?? <Illustration />}{children}
    </div>
  )
}

export function Loading() {
  const os = 'skeleton rounded-full'
  return (
    <div className="space-y-5" aria-label="Chargement…" role="status">
      <span className="sr-only">Chargement…</span>
      <div className="space-y-2.5 pt-1"><div className={`${os} h-3 w-24`} /><div className="skeleton h-9 w-2/3 rounded-xl" /></div>
      <div className="skeleton h-44 rounded-[2rem]" />
      <div className="list-group">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3.5">
            <div className={`${os} h-10 w-10 shrink-0`} />
            <div className="flex-1 space-y-2"><div className={`${os} h-3`} style={{ width: `${70 - i * 12}%` }} /><div className={`${os} h-2.5 w-1/3`} /></div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Pastille avec les initiales (équipes adverses, membres). */
export function Initials({ name, size = 40, us }: { name: string; size?: number; us?: boolean }) {
  const v = useVisuels().visuel(name)
  const ini = name.replace(/\(.*\)/, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  if (v && !us) return (
    <img src={v.url} alt="" aria-hidden loading="lazy" style={{ width: size, height: size }}
      className={`shrink-0 rounded-full ring-1 ring-inset ring-line ${v.logo ? 'bg-white object-contain p-[12%]' : 'object-cover'}`} />
  )
  return (
    <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.38 }}
      className={`num inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ring-inset ${us ? 'bg-rose text-white ring-white/20' : 'bg-white/[0.08] text-white/90 ring-line'}`}>
      {ini}
    </span>
  )
}
