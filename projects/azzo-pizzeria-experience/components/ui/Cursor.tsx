'use client'

import { useEffect, useRef } from 'react'
import { gsap } from '@/lib/gsap'
import { useFinePointer, useReducedMotion } from '@/hooks/useMediaQuery'

const SIZES = { '': 38, link: 62, label: 92, text: 6 } as const
type Mode = keyof typeof SIZES

/**
 * Custom cursor (mouse / trackpad only). A dot follows the pointer exactly, a ring trails it.
 * Elements can set data-cursor="Texte" to show a label; interactive elements enlarge the ring.
 */
export function Cursor() {
  const fine = useFinePointer()
  const reduce = useReducedMotion()
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!fine || reduce || !dot.current || !ring.current || !label.current) return
    const root = document.documentElement
    root.classList.add('has-cursor')
    const d = dot.current
    const r = ring.current
    const l = label.current
    gsap.set([d, r], { xPercent: -50, yPercent: -50 })
    const dx = gsap.quickTo(d, 'x', { duration: 0.08, ease: 'power3' })
    const dy = gsap.quickTo(d, 'y', { duration: 0.08, ease: 'power3' })
    const rx = gsap.quickTo(r, 'x', { duration: 0.42, ease: 'power3' })
    const ry = gsap.quickTo(r, 'y', { duration: 0.42, ease: 'power3' })
    let shown = false
    let mode: Mode = ''
    let text = ''
    let last = { x: 0, y: 0 }

    const setMode = (next: Mode, nextText = '') => {
      if (next === mode && nextText === text) return
      mode = next
      text = nextText
      l.textContent = nextText
      r.dataset.mode = next
      const s = SIZES[next]
      gsap.to(r, { width: s, height: s, duration: 0.38, ease: 'power3.out' })
      gsap.to(d, { scale: next === 'link' || next === 'label' ? 0 : 1, duration: 0.22 })
      gsap.to(l, { autoAlpha: next === 'label' ? 1 : 0, duration: 0.2, delay: next === 'label' ? 0.08 : 0 })
    }
    const resolve = (t: Element | null) => {
      const interactive = t?.closest?.('a, button, [role="button"], label, summary, input, textarea, select') as HTMLElement | null
      if (interactive) {
        if (interactive.matches('input, textarea, select')) return setMode('text')
        if (interactive.dataset.cursor) return setMode('label', interactive.dataset.cursor)
        return setMode('link')
      }
      const labelled = t?.closest?.('[data-cursor]') as HTMLElement | null
      if (labelled) return setMode('label', labelled.dataset.cursor ?? '')
      setMode('')
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      last = { x: e.clientX, y: e.clientY }
      resolve(e.target as Element | null)
      if (!shown) {
        shown = true
        gsap.set([d, r], { x: e.clientX, y: e.clientY })
        gsap.to([d, r], { autoAlpha: 1, duration: 0.25 })
      }
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
    }
    const onOver = (e: PointerEvent) => resolve(e.target as Element | null)
    const onLeave = () => {
      shown = false
      gsap.to([d, r], { autoAlpha: 0, duration: 0.2 })
    }
    const onDown = () => gsap.to(r, { scale: 0.85, duration: 0.15 })
    const onUp = () => {
      gsap.to(r, { scale: 1, duration: 0.3, ease: 'back.out(3)' })
      resolve(document.elementFromPoint(last.x, last.y))
    }
    // Content changes under a still pointer (scroll): re-evaluate.
    const onScroll = () => shown && resolve(document.elementFromPoint(last.x, last.y))

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerover', onOver, { passive: true })
    root.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      root.classList.remove('has-cursor')
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerover', onOver)
      root.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('scroll', onScroll)
    }
  }, [fine, reduce])

  if (!fine || reduce) return null
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[200]">
      <div
        ref={ring}
        className="cursor-ring invisible absolute left-0 top-0 grid size-[38px] place-items-center rounded-full opacity-0"
      >
        <span ref={label} className="px-2 text-center text-[11px] font-bold uppercase leading-tight tracking-[0.16em] text-ivory opacity-0" />
      </div>
      <div ref={dot} className="invisible absolute left-0 top-0 size-1.5 rounded-full bg-mozza opacity-0" />
    </div>
  )
}
