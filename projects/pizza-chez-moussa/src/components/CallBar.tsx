import { useEffect, useState } from 'react'
import { Navigation, Phone } from 'lucide-react'
import { business } from '../data/business'

/** Barre d'action mobile, visible une fois le hero passé. */
export function CallBar() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const f = () => setOn(window.scrollY > window.innerHeight * 1.2)
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  return (
    <div inert={!on} className={`fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1fr_auto] gap-2 border-t border-dore/25 bg-charbon p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-transform duration-500 lg:hidden ${on ? '' : 'translate-y-full'}`}>
      <a href={business.phoneHref} className="btn btn-dore min-h-12 px-3 py-2">
        <Phone size={18} aria-hidden="true" /> Appeler Moussa
      </a>
      <a href={business.directionsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ligne min-h-12 px-3 py-2">
        <Navigation size={18} aria-hidden="true" /> Itinéraire
      </a>
    </div>
  )
}
