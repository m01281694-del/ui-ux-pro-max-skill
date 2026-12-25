import { useEffect, useState } from 'react'
import { Navigation, Phone } from 'lucide-react'
import { business } from '../data/business'
import { ScrollTrigger } from '../lib/motion'

/** Barre d'action mobile, visible une fois le hero passé. */
export function CallBar() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const t = ScrollTrigger.create({ start: () => window.innerHeight * 1.2, end: 'max', onEnter: () => setOn(true), onLeaveBack: () => setOn(false) })
    return () => t.kill()
  }, [])
  return (
    <div inert={!on} className={`fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1fr_auto] gap-2 border-t border-dore/25 bg-charbon p-2 pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))] pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-transform duration-500 lg:hidden ${on ? '' : 'translate-y-full'}`}>
      <a href={business.phoneHref} className="btn btn-dore min-h-12 px-3 py-2 short:min-h-11 short:py-1">
        <Phone size={18} aria-hidden="true" /> Appeler Moussa
      </a>
      <a href={business.directionsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ligne min-h-12 px-3 py-2 short:min-h-11 short:py-1">
        <Navigation size={18} aria-hidden="true" /> Itinéraire
      </a>
    </div>
  )
}
