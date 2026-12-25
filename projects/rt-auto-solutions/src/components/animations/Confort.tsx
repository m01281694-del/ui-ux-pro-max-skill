'use client'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { domMax, LazyMotion, MotionConfig } from 'motion/react'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { allerA, branche } from '@/lib/defilement'

gsap.registerPlugin(ScrollTrigger)

/** Défilement doux, apparitions, parallaxe et ancres. Rien de tout cela n'est requis pour lire le site. */
export function Confort({ children }: { children: React.ReactNode }) {
  const chemin = usePathname()

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Au doigt, le défilement natif reste le meilleur.
    const lenis = new Lenis({ lerp: 0.11, syncTouch: false })
    const tic = (t: number) => lenis.raf(t * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(tic)
    gsap.ticker.lagSmoothing(0)
    branche(lenis)
    return () => { branche(); gsap.ticker.remove(tic); lenis.destroy() }
  }, [])

  useEffect(() => {
    const io = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('[data-reveal]:not(.is-in)').forEach((e) => io.observe(e))
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray<HTMLElement>('.about__img img, .pano__media img, .split__media img, .remote__media img').forEach((el) =>
        gsap.fromTo(el, { '--py': '-4%' }, { '--py': '4%', ease: 'none', scrollTrigger: { trigger: el.parentElement, scrub: true } }))
    })
    const t = setTimeout(() => ScrollTrigger.refresh(), 300)
    return () => { io.disconnect(); mm.revert(); clearTimeout(t) }
  }, [chemin])

  useEffect(() => {
    const clic = (e: MouseEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="/#"], a[href^="#"]')
      const cible = a && location.pathname === '/' && document.getElementById(a.hash.slice(1))
      if (!cible) return
      e.preventDefault()
      history.replaceState(history.state, '', a.hash)
      allerA(a.hash === '#accueil' ? 0 : cible)
      if (a.classList.contains('skip-link')) { cible.tabIndex = -1; cible.focus({ preventScroll: true }) }
    }
    document.addEventListener('click', clic, true)
    return () => document.removeEventListener('click', clic, true)
  }, [])

  return <LazyMotion features={domMax} strict><MotionConfig reducedMotion="user">{children}</MotionConfig></LazyMotion>
}
