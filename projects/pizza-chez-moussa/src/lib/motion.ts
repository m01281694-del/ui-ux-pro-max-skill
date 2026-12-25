import { useEffect, useSyncExternalStore } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import type Lenis from 'lenis'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP)
  // La barre d'adresse mobile ne doit pas déclencher de recalcul.
  ScrollTrigger.config({ ignoreMobileResize: true })
}
export { gsap, ScrollTrigger, useGSAP }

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
export const useReducedMotion = () => useSyncExternalStore(reduced.subscribe, reduced.get, () => false)
export const prefersReduced = () => typeof window !== 'undefined' && reduced.get()

/** L'utilisateur économise ses données, ou son réseau est très lent. */
export function saveData() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return !!c && (!!c.saveData || /2g/.test(c.effectiveType ?? ''))
}

let lenis: Lenis | null = null

/**
 * Défilement adouci à la molette, synchronisé avec ScrollTrigger sur une seule boucle d'animation.
 * Sur écran tactile, Lenis n'est ni téléchargé ni activé : le défilement natif reste intact.
 */
export function useSmoothScroll(isReduced: boolean) {
  useEffect(() => {
    if (isReduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let stop: (() => void) | undefined
    let alive = true
    void import('lenis').then(({ default: Lenis }) => {
      if (!alive) return
      const l = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 })
      lenis = l
      if (document.documentElement.classList.contains('is-locked')) l.stop()
      l.on('scroll', ScrollTrigger.update)
      const tick = (t: number) => l.raf(t * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
      stop = () => {
        gsap.ticker.remove(tick)
        gsap.ticker.lagSmoothing(500, 33)
        l.destroy()
        lenis = null
      }
    })
    return () => {
      alive = false
      stop?.()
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
  else el.scrollIntoView({ behavior: immediate || prefersReduced() ? 'instant' : 'smooth' })
}

/** Vrai tant que l'élément est (presque) à l'écran : coupe boucles WebGL et vidéos hors champ. */
export function onVisible(el: Element, cb: (visible: boolean) => void, margin = '0px') {
  const io = new IntersectionObserver((e) => cb(e[e.length - 1]!.isIntersecting), { rootMargin: margin })
  io.observe(el)
  return () => io.disconnect()
}

/** Appelle step 60 fois par seconde de temps réel : même ressort à 30, 60, 120 ou 144 Hz. */
export function fixedStep(step: () => void) {
  let acc = 0
  return (_t: number, dt: number) => {
    acc = Math.min(acc + dt, 67)
    let n = 0
    for (; acc >= 16; acc -= 16.667) {
      step()
      n++
    }
    return n > 0
  }
}
