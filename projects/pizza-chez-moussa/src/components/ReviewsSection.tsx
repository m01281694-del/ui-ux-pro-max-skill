import { useEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { business } from '../data/business'
import { fixedStep, gsap, onVisible, prefersReduced } from '../lib/motion'

/** Un fil par avis Google : 173 fils verticaux que le curseur fait vibrer comme une harpe. */
function Harp({ count }: { count: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!
    const ctx = c.getContext('2d')
    if (!ctx) return
    const hover = window.matchMedia('(hover: hover)').matches
    const still = prefersReduced()
    const y = new Float32Array(count)
    const v = new Float32Array(count)
    const at = new Float32Array(count).fill(0.5)
    let w = 0
    let h = 0
    let last: number | null = null
    let calm = 0
    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      ctx.lineWidth = 1.25
      // Un seul tracé par couleur au lieu de 173.
      for (const red of [false, true]) {
        ctx.strokeStyle = red ? 'rgba(142,18,32,.62)' : 'rgba(176,112,28,.42)'
        ctx.beginPath()
        for (let i = 0; i < count; i++) {
          if ((i % 9 === 4) !== red) continue
          const x = ((i + 0.5) / count) * w
          ctx.moveTo(x, 0)
          if (Math.abs(y[i]!) < 0.05) ctx.lineTo(x, h)
          else ctx.quadraticCurveTo(x + y[i]! * 2, at[i]! * h, x, h)
        }
        ctx.stroke()
      }
    }
    const step = () => {
      let e = 0
      for (let i = 0; i < count; i++) {
        v[i] = (v[i]! - y[i]! * 0.16) * 0.945
        y[i] = y[i]! + v[i]!
        e += Math.abs(v[i]!) + Math.abs(y[i]!)
      }
      calm = e > 0.5 ? 0 : calm + 1
    }
    const run = fixedStep(step)
    let running = false
    const tick = (t: number, dt: number) => {
      if (!run(t, dt)) return
      draw()
      if (calm > 4) stop()
    }
    const stop = () => {
      running = false
      gsap.ticker.remove(tick)
    }
    const pluck = (i: number, f: number, p: number) => {
      if (i < 0 || i >= count) return
      v[i] = gsap.utils.clamp(-9, 9, v[i]! + f)
      at[i] = p
      calm = 0
      if (!running) {
        running = true
        gsap.ticker.add(tick)
      }
    }
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      const p = (e.clientY - r.top) / r.height
      const i = ((e.clientX - r.left) / r.width) * count
      if (p >= 0 && p <= 1 && last !== null) {
        const [a, b] = [Math.min(last, i), Math.max(last, i)]
        for (let k = Math.ceil(a); k <= Math.floor(b); k++) pluck(k, (i - last) * 0.5 + Math.sign(i - last) * 1.6, gsap.utils.clamp(0.12, 0.88, p))
      }
      last = i
    }
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 1.5)
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * d
      c.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
      draw()
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(c)
    if (still) return () => ro.disconnect()
    let sweep: gsap.core.Tween | undefined
    const off = onVisible(c, (vis) => {
      stop()
      window.removeEventListener('pointermove', move)
      sweep?.kill()
      if (!vis) return
      if (hover) window.addEventListener('pointermove', move, { passive: true })
      const o = { i: 0 }
      let done = -1
      sweep = gsap.to(o, { i: count - 1, duration: 1.8, delay: 0.2, ease: 'power1.inOut', onUpdate: () => { while (done < o.i) pluck(++done, 5, 0.5) } })
    })
    return () => {
      off()
      ro.disconnect()
      sweep?.kill()
      gsap.ticker.remove(tick)
      window.removeEventListener('pointermove', move)
    }
  }, [count])
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />
}

export function ReviewsSection() {
  const { value, count } = business.rating
  return (
    <section id="avis" aria-labelledby="avis-title" className="on-light relative overflow-hidden bg-creme text-bordeaux">
      <Harp count={count} />
      <div className="wrap relative flex flex-col items-center py-24 text-center lg:py-32">
        <h2 id="avis-title" className="max-w-[16ch] text-[clamp(2.5rem,6vw,5.6rem)] uppercase" data-reveal>
          Ils en parlent mieux que nous
        </h2>
        <p className="mt-6 bg-[radial-gradient(closest-side,var(--color-creme)_72%,transparent)] px-9 pt-14 sm:px-16 pb-14 lg:px-32" data-reveal>
          <span className="display num block text-[clamp(8rem,24vw,21rem)] leading-[0.8] text-cerise">{value}</span>
          <span className="mt-6 block text-[1.2rem] font-semibold lg:text-[1.4rem]">
            sur 5, pour {count} avis Google
          </span>
        </p>
        <a href={business.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-cerise mt-2" data-reveal>
          Lire les avis sur Google <ArrowUpRight size={19} aria-hidden="true" />
          <span className="sr-only">(nouvel onglet)</span>
        </a>
      </div>
    </section>
  )
}
