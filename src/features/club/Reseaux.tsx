import { INSTAGRAM_URL, TIKTOK_URL } from '../../lib/club'

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}
function TiktokIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden>
      <path d="M16.6 3c.3 2.2 1.7 3.8 3.9 4v3.1c-1.5 0-2.8-.4-3.9-1.2v6.3a5.8 5.8 0 1 1-5.8-5.8c.3 0 .6 0 .9.1v3.2a2.6 2.6 0 1 0 1.8 2.5V3h3.1z" />
    </svg>
  )
}

/** Boutons vers les réseaux du club. */
export function Reseaux() {
  const lien = 'btn flex-1 bg-white/[0.06] ring-1 ring-inset ring-line hover:bg-white/[0.11]'
  return (
    <div className="flex gap-3">
      <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className={lien}><InstagramIcon />Instagram</a>
      <a href={TIKTOK_URL} target="_blank" rel="noreferrer" className={lien}><TiktokIcon />TikTok</a>
    </div>
  )
}
