import { useState } from 'react'
import { Eye } from 'lucide-react'
import { listLectures, relancerLecture, type Lecture } from './lectures'

/** Accusés de lecture d'une annonce (coach) : qui l'a lue, relance des autres. */
export function Lectures({ messageId }: { messageId: string }) {
  const [l, setL] = useState<Lecture[] | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  if (!l) return (
    <button aria-label="Voir qui a lu" className="mt-2 flex items-center gap-1 text-xs text-white/75 hover:text-white"
      onClick={() => listLectures(messageId).then(setL).catch(() => setL([]))}><Eye size={13} />Lu par…</button>
  )
  const non = l.filter((x) => !x.lu)
  return (
    <div className="mt-2 space-y-1.5 rounded-2xl bg-ink/30 p-3 text-xs">
      <p className="font-semibold">{`Lu par ${l.length - non.length} / ${l.length}`}</p>
      {non.length > 0 && <>
        <p className="text-white/80">{`Pas encore lu : ${non.map((x) => x.display_name).join(', ')}`}</p>
        {msg ? <p>{msg}</p> : (
          <button className="rounded-full bg-white/15 px-3 py-1 font-semibold hover:bg-white/25" onClick={async () => {
            try { const n = await relancerLecture(messageId); setMsg(`Relance envoyée à ${n} personne${n > 1 ? 's' : ''} ✅`) } catch { setMsg("La relance n'est pas partie.") }
          }}>Relancer</button>
        )}
      </>}
    </div>
  )
}
