'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { gsap } from '@/lib/gsap'

/** Pulls its child toward the pointer (mouse only); the inner label moves a little further. */
export function Magnetic({ children, strength = 0.32, className = '' }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const target = el.firstElementChild as HTMLElement | null
    if (!target) return
    const inner = target.querySelector<HTMLElement>('[data-magnetic-inner]')
    const xTo = gsap.quickTo(target, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.45)' })
    const yTo = gsap.quickTo(target, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.45)' })
    const ixTo = inner ? gsap.quickTo(inner, 'x', { duration: 0.6, ease: 'power3' }) : null
    const iyTo = inner ? gsap.quickTo(inner, 'y', { duration: 0.6, ease: 'power3' }) : null
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const b = el.getBoundingClientRect()
      const x = e.clientX - (b.left + b.width / 2)
      const y = e.clientY - (b.top + b.height / 2)
      xTo(x * strength)
      yTo(y * strength)
      ixTo?.(x * strength * 0.45)
      iyTo?.(y * strength * 0.45)
    }
    const leave = () => {
      xTo(0)
      yTo(0)
      ixTo?.(0)
      iyTo?.(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [strength])
  return (
    <span ref={ref} className={`inline-flex p-3 -m-3 ${className}`}>
      {children}
    </span>
  )
}
