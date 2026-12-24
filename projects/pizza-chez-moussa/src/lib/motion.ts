import { useEffect, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)
  // La barre d'adresse mobile ne doit pas déclencher de recalcul.
  ScrollTrigger.config({ ignoreMobileResize: true })
}
export { gsap, ScrollTrigger, SplitText, useGSAP }

function mediaStore(query: string) {
  return {
    subscribe(cb: () => void) {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    get: () => window.matchMedia(query).matches,
  }
}
const reduced = mediaStore('(prefers-reduced-motion: reduce)')
const desktop = mediaStore('(min-width: 1024px)')
export const useReducedMotion = () => useSyncExternalStore(reduced.subscribe, reduced.get, () => false)
export const useDesktop = () => useSyncExternalStore(desktop.subscribe, desktop.get, () => false)
export const prefersReduced = () => typeof window !== 'undefined' && reduced.get()

let lenis: Lenis | null = null

/** Défilement fluide, synchronisé avec ScrollTrigger sur une seule boucle d'animation. */
export function useSmoothScroll(isReduced: boolean) {
  useEffect(() => {
    if (isReduced) return
    const l = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 })
    lenis = l
    l.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => l.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      l.destroy()
      lenis = null
    }
  }, [isReduced])
}

export const lockScroll = (locked: boolean) => {
  if (locked) lenis?.stop()
  else lenis?.start()
  document.documentElement.classList.toggle('is-locked', locked)
}

export function scrollToId(id: string, immediate = false) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { duration: 1.4, immediate, force: true })
  else el.scrollIntoView({ behavior: 'auto' })
}

/** Vrai tant que l'élément est (presque) à l'écran : coupe boucles WebGL et vidéos hors champ. */
export function onVisible(el: Element, cb: (visible: boolean) => void, margin = '0px') {
  const io = new IntersectionObserver((e) => cb(e[e.length - 1]!.isIntersecting), { rootMargin: margin })
  io.observe(el)
  return () => io.disconnect()
}
