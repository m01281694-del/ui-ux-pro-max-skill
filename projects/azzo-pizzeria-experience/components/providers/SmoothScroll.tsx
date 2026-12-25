'use client'

import Lenis from 'lenis'
import { useEffect } from 'react'
import { gsap, ScrollTrigger } from '@/lib/gsap'

let instance: Lenis | null = null

/** Anchors of the previous site, so its old links still open the right section. */
const LEGACY_IDS: Record<string, string> = {
  accueil: 'top',
  restaurant: 'manifeste',
  pizzas: 'carte',
  'pizza-du-mois': 'carte',
  contact: 'infos',
}

/** Smooth scroll to an element id, with or without Lenis. */
export function scrollToId(id: string, { immediate = false }: { immediate?: boolean } = {}) {
  const el = document.getElementById(id)
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (instance && !reduce) {
    // Lenis subtracts the page's scroll-padding-top (kept for keyboard focus under the header):
    // add it back so every section lands exactly at the top (sticky scenes are then pinned at once).
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    instance.scrollTo(el, { offset: pad, duration: 1.6, immediate, force: immediate })
  } else {
    el.scrollIntoView({ behavior: reduce || immediate ? 'auto' : 'smooth', block: 'start' })
  }
  // Move focus for keyboard and screen-reader users.
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

export function lockScroll(locked: boolean) {
  if (instance) {
    if (locked) instance.stop()
    else instance.start()
  }
  document.documentElement.style.overflow = locked ? 'hidden' : ''
}

/**
 * Lenis drives the page on wheel / trackpad; touch keeps native momentum.
 * One clock: Lenis is ticked by GSAP so ScrollTrigger and Lenis never disagree.
 */
/** Where a section's top sits after scrollToId: 0 with Lenis, the scroll padding natively. */
function landingTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return instance && !reduce ? 0 : parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
}

/** Section named by the address's anchor (new or legacy id); the address is updated to the new id. */
function hashTarget(): HTMLElement | null {
  const raw = decodeURIComponent(window.location.hash.slice(1))
  if (!raw) return null
  const id = LEGACY_IDS[raw] ?? raw
  const el = document.getElementById(id)
  if (!el) return null
  if (id !== raw) history.replaceState(null, '', `#${id}`)
  return el
}

export function SmoothScroll() {
  // Anchors work on arrival (old links included) and when only the anchor changes, with or without Lenis.
  useEffect(() => {
    let timer = 0
    let settle = 0
    const stop = () => window.clearInterval(settle)
    const arrive = () => {
      if (!window.location.hash) return
      timer = window.setTimeout(() => {
        ScrollTrigger.refresh()
        const el = hashTarget()
        if (!el) return
        scrollToId(el.id, { immediate: true })
        // pinned sections and late images can still move the target: follow it until it holds still,
        // and leave the page alone as soon as the visitor scrolls
        let calm = 0
        let runs = 0
        settle = window.setInterval(() => {
          if (++runs > 16) return stop()
          if (Math.abs(el.getBoundingClientRect().top - landingTop()) <= 4) {
            if (++calm >= 3) stop()
            return
          }
          calm = 0
          scrollToId(el.id, { immediate: true })
        }, 200)
      }, 60)
    }
    const onHash = () => {
      const el = hashTarget()
      if (el) scrollToId(el.id)
    }
    if (document.readyState === 'complete') arrive()
    else window.addEventListener('load', arrive, { once: true })
    window.addEventListener('hashchange', onHash)
    const opts = { passive: true } as const
    for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) window.addEventListener(ev, stop, opts)
    return () => {
      window.removeEventListener('load', arrive)
      window.removeEventListener('hashchange', onHash)
      for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) window.removeEventListener(ev, stop)
      window.clearTimeout(timer)
      stop()
    }
  }, [])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ autoRaf: false, lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 })
    instance = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    // Same-page anchors go through Lenis (with header offset).
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return
      const id = a.getAttribute('href')!.slice(1)
      if (!id || !document.getElementById(id)) return
      e.preventDefault()
      scrollToId(id)
      history.replaceState(null, '', `#${id}`)
    }
    document.addEventListener('click', onClick)

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh, { once: true })
    document.fonts?.ready.then(refresh)

    return () => {
      document.removeEventListener('click', onClick)
      gsap.ticker.remove(tick)
      lenis.destroy()
      instance = null
    }
  }, [])
  return null
}
