'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icone } from '@/components/ui/commun'
import { services } from '@/data/site'
import { fige } from '@/lib/defilement'

const liens = [
  ['/#accueil', 'Accueil'],
  ['/#pieces', 'Pièces automobiles'],
  ['/vehicules', 'Véhicules'],
  ...(services.estimation.actif ? [['/estimation', 'Estimation']] : []),
  ['/#entreprise', 'Notre entreprise'],
  ['/#contact', 'Contact'],
]

export function Entete() {
  const chemin = usePathname()
  const [menu, setMenu] = useState(false)
  const [descendu, setDescendu] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  const panneau = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const f = () => setDescendu(scrollY > 40)
    f()
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])

  useEffect(() => {
    if (!menu) return
    fige(true)
    const b = bouton.current
    const cibles = [...panneau.current!.querySelectorAll<HTMLElement>('a, button')]
    cibles[0].focus()
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
      if (e.key !== 'Tab') return
      const [a, z] = [cibles[0], cibles.at(-1)!]
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    const large = matchMedia('(min-width: 1101px)')
    const ferme = () => setMenu(false)
    addEventListener('keydown', touche)
    large.addEventListener('change', ferme)
    return () => { fige(false); removeEventListener('keydown', touche); large.removeEventListener('change', ferme); b?.focus({ preventScroll: true }) }
  }, [menu])

  return (
    <>
      <header className={`header ${descendu || menu ? 'is-scrolled' : ''}`}>
        <div className="header__inner">
          <Link href="/#accueil" className="header__logo" aria-label="RT AUTO SOLUTIONS, accueil"><Image src="/img/logo-light.webp" width={720} height={313} sizes="150px" alt="" loading="eager" /></Link>
          <nav className="nav" aria-label="Navigation principale">
            <ul className="nav__list">{liens.map(([h, t]) => <li key={h}><Link className={`nav__link ${chemin === h || (h === '/vehicules' && chemin.startsWith(h)) ? 'is-active' : ''}`} href={h}>{t}</Link></li>)}</ul>
          </nav>
          <div className="header__actions">
            <button className="icon-btn" type="button" data-open="recherche" aria-label="Rechercher sur le site"><Icone nom="search" /></button>
            <button className="btn btn--red btn--sm header__cta" type="button" data-open="devis">Demander un devis <span className="btn__arrow" aria-hidden="true">→</span></button>
            <button ref={bouton} className="burger" type="button" aria-label="Ouvrir le menu" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(true)}><span /><span /><span /></button>
          </div>
        </div>
      </header>
      <div className={`mobile-menu ${menu ? 'is-open' : ''}`} id="menu" inert={!menu}>
        <div className="mobile-menu__backdrop" onClick={() => setMenu(false)} />
        <div className="mobile-menu__panel" ref={panneau} role="dialog" aria-modal="true" aria-label="Menu" data-lenis-prevent>
          <div className="mobile-menu__head">
            <Image src="/img/logo-light.webp" width={720} height={313} sizes="120px" alt="RT AUTO SOLUTIONS" />
            <button className="icon-btn" type="button" aria-label="Fermer le menu" onClick={() => setMenu(false)}><Icone nom="close" /></button>
          </div>
          <nav aria-label="Navigation mobile"><ul className="mobile-menu__list">{liens.map(([h, t], i) => <li key={h}><Link href={h} onClickCapture={() => { fige(false); setMenu(false) }}><span>0{i + 1}</span>{t}</Link></li>)}</ul></nav>
          <div className="mobile-menu__foot">
            <button className="btn btn--red btn--block" type="button" data-open="devis" onClick={() => setMenu(false)}>Demander un devis <span className="btn__arrow" aria-hidden="true">→</span></button>
            <p className="mobile-menu__slogan">« De la pièce au véhicule, nous avons la solution. »</p>
          </div>
        </div>
      </div>
    </>
  )
}
