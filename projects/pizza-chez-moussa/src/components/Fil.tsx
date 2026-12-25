import { useEffect, useRef } from 'react'
import { fixedStep, gsap, onVisible, prefersReduced } from '../lib/motion'

/**
 * « Le fil » : la signature graphique du site. Un fil de mozzarella tendu entre deux sections,
 * qui vibre quand le curseur (ou le défilement) le touche.
 */
export function Fil({ className = '', color = 'var(--color-dore)' }: { className?: string; color?: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const path = useRef<SVGPathElement>(null)

  useEffect(() => {
    const el = svg.current!
    const p = path.current!
    if (prefersReduced()) return
    const H = 160
    const hover = window.matchMedia('(hover: hover)').matches
    let w = 0
    let x = 0.5
    let y = 0
    let v = 0
    let running = false
    let lastY: number | null = null
    const draw = () => p.setAttribute('d', `M0 ${H / 2} Q ${x * w} ${H / 2 + y * 2} ${w} ${H / 2}`)
    const step = () => {
      v += -y * 0.13
      v *= 0.93
      y += v
    }
    const run = fixedStep(step)
    const tick = (t: number, dt: number) => {
      if (!run(t, dt)) return
      if (Math.abs(y) < 0.05 && Math.abs(v) < 0.05) {
        y = v = 0
        gsap.ticker.remove(tick)
        running = false
      }
      draw()
    }
    const pluck = (px: number, force: number) => {
      x = gsap.utils.clamp(0.08, 0.92, px)
      v += force
      if (!running) {
        running = true
        gsap.ticker.add(tick)
      }
    }
    const size = () => {
      w = el.clientWidth
      el.setAttribute('viewBox', `0 0 ${w} ${H}`)
      draw()
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const cy = e.clientY - r.top - H / 2
      if (lastY !== null && Math.sign(cy) !== Math.sign(lastY)) pluck((e.clientX - r.left) / r.width, gsap.utils.clamp(-16, 16, (cy - lastY) * 0.9))
      lastY = Math.abs(cy) < 120 ? cy : null
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(el)
    const off = onVisible(el, (vis) => {
      if (vis) {
        if (hover) window.addEventListener('pointermove', move, { passive: true })
        pluck(0.35 + Math.random() * 0.3, 9)
      } else window.removeEventListener('pointermove', move)
    })
    return () => {
      off()
      ro.disconnect()
      window.removeEventListener('pointermove', move)
      gsap.ticker.remove(tick)
    }
  }, [])

  return (
    <svg ref={svg} aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 160" className={`pointer-events-none relative z-10 -my-20 block h-40 w-full ${className}`}>
      <path ref={path} d="M0 80 L100 80" fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
