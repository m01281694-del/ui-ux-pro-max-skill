'use client'

import { useEffect, useRef } from 'react'

/** Anneau rouge de la maquette d'origine et boutons aimantés. Souris uniquement. */
export function Curseur() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return
    const [point, anneau] = ref.current!.children as unknown as HTMLElement[]
    let x = 0, y = 0, ax = 0, ay = 0, id = 0
    let aimant: HTMLElement | null = null
    const lache = () => { if (aimant) { aimant.style.translate = ''; aimant = null } }
    const suit = () => {
      ax += (x - ax) * 0.18; ay += (y - ay) * 0.18
      anneau.style.transform = `translate3d(${ax}px,${ay}px,0)`
      id = Math.abs(x - ax) + Math.abs(y - ay) > 0.2 ? requestAnimationFrame(suit) : 0
    }
    const bouge = (e: PointerEvent) => {
      if (!document.documentElement.classList.contains('has-cursor')) { ax = e.clientX; ay = e.clientY; document.documentElement.classList.add('has-cursor') }
      x = e.clientX; y = e.clientY
      point.style.transform = `translate3d(${x}px,${y}px,0)`
      const c = e.target as Element
      ref.current!.classList.toggle('is-hover', !!c.closest?.('a, button, select, label, input, textarea, [data-tourne]'))
      const b = c.closest?.<HTMLElement>('.btn') ?? null
      if (b !== aimant) lache()
      if (b) {
        aimant = b
        const r = b.getBoundingClientRect()
        b.style.translate = `${((x - r.left) / r.width - 0.5) * 10}px ${((y - r.top) / r.height - 0.5) * 8}px`
      }
      if (!id) id = requestAnimationFrame(suit)
    }
    const sort = () => { lache(); ref.current?.classList.add('is-hidden') }
    const entre = () => ref.current?.classList.remove('is-hidden')
    addEventListener('pointermove', bouge, { passive: true })
    document.documentElement.addEventListener('pointerleave', sort)
    document.documentElement.addEventListener('pointerenter', entre)
    return () => {
      cancelAnimationFrame(id); lache()
      removeEventListener('pointermove', bouge)
      document.documentElement.removeEventListener('pointerleave', sort)
      document.documentElement.removeEventListener('pointerenter', entre)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [])
  return <div className="cursor" ref={ref} aria-hidden="true"><span className="cursor__dot" /><span className="cursor__ring" /></div>
}
