'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Link from 'next/link'
import { useRef, type CSSProperties } from 'react'
import { Carte, NoteExemples } from '@/components/vehicles/Carte'
import { Titre } from '@/components/ui/commun'
import { vehicules } from '@/data/vehicules'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/** Allée du showroom : défile à l'horizontale sur ordinateur, au doigt sur téléphone. */
export function Vitrine() {
  const ref = useRef<HTMLElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    gsap.matchMedia().add('(min-width: 1025px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.to(rail.current, {
        x: () => -(rail.current!.scrollWidth - innerWidth), ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true },
      })
    })
  }, { scope: ref })
  return (
    <section ref={ref} className="allee section--light" id="vehicules" aria-labelledby="vehicles-title" style={{ '--n': vehicules.length + 1 } as CSSProperties}>
      <div className="allee__cadre">
        <div className="container allee__tete">
          <Titre surtitre="Véhicules d’occasion" id="vehicles-title">Trouvez votre <em>prochain véhicule</em></Titre>
          <div data-reveal>{vehicules.some((v) => v.exemple) && <NoteExemples />}<Link className="btn btn--dark btn--sm" href="/vehicules">Tout le catalogue <span className="btn__arrow" aria-hidden="true">→</span></Link></div>
        </div>
        <div className="allee__rail" ref={rail} data-lenis-prevent-touch>
          {vehicules.map((v) => <Carte key={v.slug} v={v} />)}
          <Link href="/vehicules" className="allee__fin"><span>Filtrer,<br />trier,<br /><em>choisir</em></span><small>Ouvrir le catalogue →</small></Link>
        </div>
      </div>
    </section>
  )
}
