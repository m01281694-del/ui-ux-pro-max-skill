import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, Phone } from 'lucide-react'
import { business } from '../data/business'
import { formatPrice, SHOW_COMPOSITIONS } from '../data/menu'
import { moussa, moussaIngredients, signatures } from '../data/signatures'
import { gsap, onVisible, prefersReduced, useGSAP } from '../lib/motion'
import { LoopVideo } from './LoopVideo'
import { Photo, webp } from './Photo'

// Amandes effilées : position (%), taille (vw), rotation, profondeur.
const almonds = [
  [8, 58, 6.5, -30, 1, 1], [19, 74, 5, 60, 2, 1.3], [31, 62, 4, 15, 3, 0.9], [44, 78, 5.6, -70, 4, 1.4], [58, 60, 4.4, 40, 1, 1],
  [69, 76, 6, -15, 2, 1.5], [82, 61, 5, 80, 3, 1.1], [92, 72, 7, -50, 4, 1.7], [38, 90, 8, 25, 2, 2.1], [75, 91, 9, -35, 1, 2.3],
] as const

function MoussaScene() {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      if (prefersReduced()) return
      const q = gsap.utils.selector(root)
      gsap
        .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
        .fromTo(q('.moussa-pizza'), { yPercent: 62, scale: 1.12 }, { yPercent: 0, scale: 1, duration: 0.62, ease: 'power2.out' }, 0)
        .fromTo(q('.moussa-word'), { yPercent: 38, scale: 0.92 }, { yPercent: 0, scale: 1, duration: 0.5, ease: 'power2.out' }, 0)
        .fromTo(q('.almond'), { y: (i) => -window.innerHeight * (0.75 + almonds[i]![5] * 0.3), rotate: (i) => almonds[i]![3] - 260 }, { y: 0, rotate: (i) => almonds[i]![3], duration: 0.42, ease: 'power1.in', stagger: 0.012 }, 0.18)
        .fromTo(q('.moussa-shade'), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.36)
        .fromTo(q('.moussa-info'), { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.44)
        .fromTo(q('.moussa-ing'), { opacity: 0.22 }, { opacity: 1, duration: 0.07, stagger: 0.05 }, 0.54)
        .to(q('.moussa-pizza'), { scale: 1.06, duration: 0.3 }, 0.7)
      gsap.from(q('.moussa-word'), { opacity: 0, duration: 0.8, scrollTrigger: { trigger: root.current, start: 'top 60%' } })
    },
    { scope: root },
  )
  return (
    <div ref={root} className="moussa relative">
      <div className="sticky top-0 h-svh min-h-[38rem] overflow-hidden short:min-h-0 bg-[#16060a] motion-reduce:relative">
        {/* Le mot est découpé dans une vidéo de miel (fond sombre et lettres blanches en multiplication). */}
        <div className="honey absolute inset-x-0 top-0 overflow-hidden">
          <LoopVideo name="miel" className="absolute inset-0 size-full object-cover" />
          <div className="honey-word absolute inset-0 flex justify-center short:pt-[4.6rem] pt-[13svh] md:pt-[15svh]">
            <h2 className="moussa-word text-center">
              <span className="sr-only">Moussa, la signature de la maison</span>
              <span aria-hidden="true" className="mot-1">MOUSSA</span>
              <span aria-hidden="true" className="mot-2">
                MOU
                <br />
                SSA
              </span>
            </h2>
          </div>
        </div>
        <Photo name="sig/moussa" fallback={webp('sig/moussa', 1100, 1999)} sizes="(min-width:768px) 112vw, 90vw" width={1999} height={1875} alt="Pizza au chèvre fondu et à la croûte dorée, photo d’illustration" className="moussa-pizza absolute top-[49svh] left-1/2 -ml-[82vw] w-[164vw] max-w-none will-change-transform md:top-[46svh] md:-ml-[56vw] md:w-[112vw]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {almonds.map(([x, y, w, r, n, d], i) => (
            <img key={i} src={`/img/sig/amande-${n}.webp`} alt="" width={260} height={160} loading="lazy" className="almond absolute" style={{ left: `${x}%`, top: `${y}%`, width: `clamp(2.4rem, ${w}vw, 9rem)`, rotate: '0deg', transform: `rotate(${r}deg)`, filter: d > 2 ? 'blur(3px)' : undefined }} />
          ))}
        </div>
        <div className="moussa-shade absolute inset-x-0 bottom-0 h-[62%] bg-linear-to-t from-[#16060a] via-[#16060a]/88 via-52% to-transparent lg:h-[52%]" />
        <div className="moussa-info wrap absolute inset-x-0 bottom-24 short:bottom-[4.6rem] lg:bottom-14">
          <div className="grid items-end gap-6 short:grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto] lg:gap-16">
            <p className="display max-w-[24ch] text-[clamp(1.4rem,7vw,1.8rem)] lg:text-[clamp(1.75rem,3.7vw,3.7rem)] short:text-[1.35rem] leading-[1.06]">
              {moussaIngredients.map((x, i) => (
                <span key={x} className="moussa-ing">
                  {i ? x.toLowerCase() : x}
                  {i < moussaIngredients.length - 1 ? ', ' : ''}
                </span>
              ))}
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:flex-col lg:items-end lg:gap-4">
              <p className="display num text-[clamp(3.6rem,8.5vw,8rem)] short:text-[2.6rem] leading-[0.85] whitespace-nowrap text-dore">{formatPrice(moussa.price)}&nbsp;€</p>
              <a href={business.phoneHref} className="btn btn-dore">
                <Phone size={18} aria-hidden="true" /> Commander
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SignatureStage() {
  // turn alterne les deux calques de halo ; prev garde la teinte qui s'efface.
  const [{ index, dir, prev: before, turn }, setState] = useState({ index: 0, dir: 1, prev: 0, turn: 0 })
  // Photos déjà demandées : la pizza affichée et ses deux voisines.
  const [near, setNear] = useState(false)
  const [loaded, setLoaded] = useState<ReadonlySet<number>>(() => new Set([0]))
  const root = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const shownRef = useRef(0)
  const n = signatures.length
  const s = signatures[index]!

  const go = useCallback((to: number, d: number) => {
    if (busy.current) return
    setState((o) => ({ index: (to + n) % n, dir: d, prev: o.index, turn: o.turn + 1 }))
  }, [n])

  // Entrée / sortie des pizzas
  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      const prev = shownRef.current
      const slides = q('.slide') as HTMLElement[]
      const enter = slides[index]!
      if (prefersReduced()) {
        slides.forEach((el, i) => gsap.set(el, { autoAlpha: i === index ? 1 : 0 }))
        shownRef.current = index
        return
      }
      if (prev === index) {
        slides.forEach((el, i) => gsap.set(el, { autoAlpha: i === index ? 1 : 0 }))
        return
      }
      const leave = slides[prev]!
      shownRef.current = index
      busy.current = true
      const W = window.innerWidth
      const roll = (i: number) => (signatures[i]!.spin ? 200 : 14)
      gsap
        .timeline({ onComplete: () => void (busy.current = false) })
        .set(enter, { autoAlpha: 1, zIndex: 2 })
        .set(leave, { zIndex: 1 })
        .to(leave, { x: -dir * W * 0.95, rotate: -dir * roll(prev), scale: 0.72, duration: 0.95, ease: 'power3.in' }, 0)
        .fromTo(enter, { x: dir * W * 0.95, rotate: dir * roll(index), scale: 0.8 }, { x: 0, rotate: 0, scale: 1, duration: 1.25, ease: 'power3.out' }, 0.42)
        .set(leave, { autoAlpha: 0, x: 0, rotate: 0, scale: 1 })
        .from(q('.sig-char'), { yPercent: 110, duration: 0.8, stagger: 0.022, ease: 'power4.out' }, 0.5)
        .from(q('.sig-late'), { y: 24, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0.75)
      return () => void (busy.current = false)
    },
    { scope: root, dependencies: [index], revertOnUpdate: false },
  )

  // Les voisines sont téléchargées et décodées d'avance : la pizza suivante arrive sans à-coup.
  useEffect(() => onVisible(root.current!, (v) => v && setNear(true), '60% 0px'), [])
  useEffect(() => {
    if (!near) return
    // Après l'animation en cours, jamais au moment du clic.
    const need = [index, (index + 1) % n, (index - 1 + n) % n]
    if (need.every((i) => loaded.has(i))) return
    const id = window.setTimeout(() => setLoaded((o) => new Set([...o, ...need])), loaded.size === 1 ? 0 : 1500)
    return () => window.clearTimeout(id)
  }, [near, index, n, loaded])
  useEffect(() => {
    if (loaded.size > 1) root.current!.querySelectorAll<HTMLImageElement>('.slide img').forEach((im) => void im.decode().catch(() => {}))
  }, [loaded])

  // Rotation lente + profondeur au curseur, seulement quand la scène est visible.
  useEffect(() => {
    if (prefersReduced()) return
    const el = root.current!
    const depth = el.querySelector<HTMLElement>('.sig-depth')!
    const qx = gsap.quickTo(depth, 'x', { duration: 0.9, ease: 'power3' })
    const qy = gsap.quickTo(depth, 'y', { duration: 0.9, ease: 'power3' })
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      qx(((e.clientX - r.left) / r.width - 0.5) * -34)
      qy(((e.clientY - r.top) / r.height - 0.5) * -26)
    }
    if (window.matchMedia('(hover: hover)').matches) el.addEventListener('pointermove', move)
    const off = onVisible(el, (v) => el.classList.toggle('is-on', v))
    return () => {
      off()
      el.removeEventListener('pointermove', move)
    }
  }, [])

  // Balayage tactile
  const touch = useRef<[number, number] | null>(null)
  const next = signatures[(index + 1) % n]!

  return (
    <div
      ref={root}
      role="group"
      aria-roledescription="carrousel"
      aria-label="Nos autres pizzas signatures"
      className="stage relative flex min-h-[44rem] short:min-h-[max(100svh,22rem)] flex-col overflow-hidden lg:h-svh lg:min-h-[42rem]"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1, 1)
        if (e.key === 'ArrowLeft') go(index - 1, -1)
      }}
      onTouchStart={(e) => (touch.current = [e.touches[0]!.clientX, e.touches[0]!.clientY])}
      onTouchEnd={(e) => {
        if (!touch.current) return
        const dx = e.changedTouches[0]!.clientX - touch.current[0]
        const dy = e.changedTouches[0]!.clientY - touch.current[1]
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1)
        touch.current = null
      }}
    >
      {[0, 1].map((k) => (
        <div key={k} aria-hidden="true" className="stage-glow" style={{ '--glow': signatures[turn % 2 === k ? index : before]!.glow, opacity: turn % 2 === k ? 1 : 0 } as CSSProperties} />
      ))}
      <div className="sig-depth relative mt-20 h-[88vw] max-h-[30rem] w-full short:absolute short:inset-0 short:mt-0 short:h-auto short:max-h-none lg:absolute lg:inset-0 lg:mt-0 lg:h-auto lg:max-h-none">
        {signatures.map((x, i) => (
          <div key={x.slug} className={`slide absolute inset-y-0 right-0 flex items-center ${x.bleed ? 'justify-end' : 'justify-center lg:justify-end lg:pr-[4vw]'} w-full short:w-[56%] lg:w-[62%]`} style={{ visibility: i === 0 ? 'visible' : 'hidden' }}>
            <div className={`relative ${x.bleed ? 'w-[88%]' : x.slug === 'americaine' ? 'w-[96%]' : 'w-[86%]'} max-lg:max-w-[30rem] ${x.bleed ? 'max-lg:mr-0' : ''}`} style={{ maxWidth: `min(100%, calc(${x.slug === 'americaine' ? 100 : 82}svh * ${x.w / x.h}))` }}>
              <div aria-hidden="true" className="absolute inset-x-[4%] top-[10%] -bottom-[7%] rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.75),transparent)]" />
              {loaded.has(i) || i === index ? (
                <Photo name={`sig/${x.slug}`} fallback={webp(`sig/${x.slug}`, 760, x.w)} sizes="(min-width:1024px) 52vw, (max-width:767px) 60vw, 30rem" width={x.w} height={x.h} alt={i === index ? `Pizza ${x.name}, photo d’illustration` : ''} loading={near ? 'eager' : 'lazy'} className={`relative h-auto w-full ${x.spin ? 'spin' : ''}`} />
              ) : (
                <div style={{ aspectRatio: `${x.w} / ${x.h}` }} />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="wrap pointer-events-none relative z-10 flex flex-1 flex-col justify-end pt-6 pb-24 short:pt-20 short:pb-[4.6rem] lg:h-full lg:justify-between lg:pt-32 lg:pb-12">
        <div aria-live="polite" aria-atomic="true">
          <h3 key={s.name} aria-label={s.name} className="[text-shadow:0_0_2.2rem_rgb(20_4_6/0.75)] text-[min(15.2vw,5.6rem)] short:text-[2.9rem] lg:text-[min(10.4vw,21svh)]">
            <span aria-hidden="true" className="flex">
              {[...s.name].map((c, i) => (
                <span key={i} className="-mt-[0.2em] inline-block overflow-hidden pt-[0.2em] pb-[0.06em]">
                  <span className="sig-char inline-block">{c}</span>
                </span>
              ))}
            </span>
          </h3>
          <div key={index} className="mt-3 flex flex-col gap-4 short:mt-1 short:gap-2 lg:mt-8">
            {SHOW_COMPOSITIONS && s.desc && <p className="sig-late max-w-[32ch] text-[1.1rem] leading-snug short:text-base text-creme/95 lg:text-[1.35rem]">{s.desc}</p>}
            <p className="sig-late display num text-[3.6rem] leading-none short:text-[2.3rem] text-dore lg:text-[6.4rem]">{formatPrice(s.price)}&nbsp;€</p>
          </div>
        </div>
        <div className="pointer-events-auto mt-7 flex items-center gap-3 short:mt-3 self-start">
          <button type="button" onClick={() => go(index - 1, -1)} className="btn btn-ligne size-14 !p-0">
            <ArrowLeft aria-hidden="true" />
            <span className="sr-only">Signature précédente</span>
          </button>
          <button type="button" onClick={() => go(index + 1, 1)} className="btn btn-dore">
            <span className="sr-only">Signature suivante : </span>
            {next.name} <ArrowRight size={19} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function SignatureSection() {
  return (
    <section id="signatures" aria-label="Nos signatures">
      <MoussaScene />
      <SignatureStage />
    </section>
  )
}
