'use client'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import { ArrowRight, Plus } from 'lucide-react'
import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { GROUPS, PIECES, type GroupId } from '@/data/anatomy'
import { SPRITES, type SpriteName } from '@/data/sprites'
import { AI, REAL } from '@/data/media'
import { SITE } from '@/data/site'
import { VEGETARIENNE } from '@/data/menu'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { cart } from '@/lib/cart'
import { flyToCart } from '@/lib/fly'
import { formatPrice } from '@/lib/format'
import { applyGroupAction, countFor } from '@/lib/menuFilter'
import { useInView } from '@/hooks/useInView'
import { useIsDesktop, useReducedMotion } from '@/hooks/useMediaQuery'
import { useWebGL } from '@/hooks/useWebGL'
import { scrollToId } from '@/components/providers/SmoothScroll'
import { SplitReveal } from '@/components/animations/SplitReveal'
import type { BurstBridge } from '@/components/3d/IngredientBurst'

const IngredientBurst = dynamic(() => import('@/components/3d/IngredientBurst'), { ssr: false })

/** Label hints come from the real menu: the same counts the menu shows after a click. */
const HINTS = Object.fromEntries(
  GROUPS.map((g) => {
    if (g.action.type === 'all') return [g.id, 'Sur toutes nos pizzas']
    if (g.action.type === 'category') return [g.id, `${countFor('tomate', null, '')} pizzas base tomate`]
    const n = countFor('tomate', g.action.value, '') + countFor('creme', g.action.value, '')
    return [g.id, `Dans ${n} pizza${n > 1 ? 's' : ''}`]
  }),
) as Record<GroupId, string>

/** « Cinq ingrédients… », counted from the menu's own composition of the Végétarienne. */
const WORDS = ['Zéro', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix']
const VEGE_COUNT = (VEGETARIENNE.description ?? '').replace(/\.$/, '').split(',').filter((x) => x.trim()).length
const VEGE_BASE = VEGETARIENNE.category === 'creme' ? 'crème fraîche' : 'tomate'

const DISCLOSURE =
  'Fond, lamelles de poivron et oignons : visuels générés par IA d’après notre Végétarienne · autres ingrédients : photos d’illustration détourées · visuels non contractuels'

function goToMenu(id: GroupId) {
  const g = GROUPS.find((x) => x.id === id)
  if (!g) return
  applyGroupAction(g.action)
  scrollToId('carte')
}

export function Anatomy() {
  const webgl = useWebGL()
  const reduce = useReducedMotion()
  const immersive = webgl === true && !reduce
  return immersive ? <AnatomyImmersive /> : <AnatomyStatic animate={!reduce} />
}

/* ------------------------------ immersive (WebGL) ----------------------------- */

function AnatomyImmersive() {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const desktop = useIsDesktop()
  const nearby = useInView(section, '800px 0px')
  const visible = useInView(section, '0px')
  const drag = useRef({ x: 0, moved: false, active: false })
  const progressRef = useRef(0)
  const labelsRef = useRef<Partial<Record<GroupId, HTMLElement | null>>>({})
  const dragRef = useRef(0)
  const hoveredRef = useRef<GroupId | null>(null)

  const onHover = useCallback((g: GroupId | null) => {
    const st = stage.current
    if (st) st.dataset.cursor = g ? `Voir · ${GROUPS.find((x) => x.id === g)?.label.split(' ')[0]}` : 'Glisser'
    for (const gr of GROUPS) {
      const el = labelsRef.current[gr.id]
      if (el) el.dataset.hover = gr.id === g ? '1' : '0'
    }
  }, [])
  const bridge: BurstBridge = { progressRef, labelsRef, dragRef, hoveredRef, onHover }

  useGSAP(
    () => {
      const st = { trigger: section.current, start: 'top top', end: 'bottom bottom', scrub: 1 }
      ScrollTrigger.create({
        trigger: section.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          progressRef.current = self.progress
        },
      })
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: st })
      tl.fromTo('[data-bg]', { scale: 1.04 }, { scale: 1.16, duration: 0.5 }, 0)
        .to('[data-bg]', { scale: 1.06, duration: 0.25 }, 0.72)
        .to('[data-bg-sharp]', { opacity: 0, duration: 0.2 }, 0.13)
        .to('[data-bg-sharp]', { opacity: 1, duration: 0.14 }, 0.8)
        .to('[data-bg-shade]', { opacity: 0.5, duration: 0.25 }, 0.13)
        .to('[data-bg-shade]', { opacity: 0.15, duration: 0.14 }, 0.8)
        .to('[data-a-intro]', { yPercent: -40, autoAlpha: 0, duration: 0.1 }, 0.12)
        .fromTo('[data-a-cap="1"]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.16)
        .to('[data-a-cap="1"]', { autoAlpha: 0, y: -30, duration: 0.05 }, 0.34)
        .fromTo('[data-a-cap="2"]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.4)
        .to('[data-a-cap="2"]', { autoAlpha: 0, y: -30, duration: 0.05 }, 0.72)
        .fromTo('[data-a-cap="3"]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.78)
        .to('[data-a-cap="3"]', { autoAlpha: 0, y: -30, duration: 0.04 }, 0.88)
        .fromTo('[data-a-final]', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.07 }, 0.9)
        .fromTo('[data-a-progress]', { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0)
    },
    { scope: section },
  )

  const onDown = (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse') return
    drag.current = { x: e.clientX, moved: false, active: true }
  }
  const onMove = (e: ReactPointerEvent) => {
    if (!drag.current.active) return
    const dx = e.clientX - drag.current.x
    if (Math.abs(dx) > 6) drag.current.moved = true
    dragRef.current = Math.max(-0.7, Math.min(0.7, (dx / window.innerWidth) * 1.6))
  }
  const onUp = () => {
    drag.current.active = false
    dragRef.current = 0
  }
  const onClick = () => {
    if (drag.current.moved) return
    const g = hoveredRef.current
    if (g) goToMenu(g)
  }

  return (
    <section ref={section} id="anatomie" aria-labelledby="anatomie-titre" className="relative h-[420svh] bg-night">
      <div
        ref={stage}
        data-cursor="Glisser"
        className="sticky top-0 h-[100svh] overflow-hidden"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        onClick={onClick}
      >
        {/* background: the film's Végétarienne, sharp → defocused → sharp */}
        <div data-bg className="absolute inset-0 will-change-transform">
          <Image src="/img/explosion-fond-flou.jpg" alt="" fill sizes="100vw" className="object-cover" quality={70} />
          <div data-bg-sharp className="absolute inset-0">
            <Image src={AI.explosion!.src} alt={AI.explosion!.alt} fill sizes="100vw" className="object-cover" quality={80} />
          </div>
        </div>
        <div data-bg-shade className="pointer-events-none absolute inset-0 bg-night opacity-0" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,transparent_35%,rgb(10_8_6/0.8)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-night to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-night to-transparent" />

        {nearby && <IngredientBurst bridge={bridge} active={visible} compact={!desktop} />}

        {/* labels, placed every frame by the scene */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              tabIndex={-1}
              ref={(el) => {
                labelsRef.current[g.id] = el
              }}
              onClick={(e) => {
                e.stopPropagation()
                goToMenu(g.id)
              }}
              data-side="right"
              data-cursor="Voir la carte"
              className="anatomy-label pointer-events-auto absolute left-0 top-0 opacity-0"
            >
              <span className="anatomy-dot" />
              <span className="anatomy-pill">
                <span className="block text-[0.8rem] font-bold leading-tight text-cream sm:text-[0.95rem]">{g.label}</span>
                <span className="hidden text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-mozza sm:block">{HINTS[g.id]}</span>
              </span>
            </button>
          ))}
        </div>

        {/* titles */}
        <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1600px] flex-col px-5 pb-10 pt-28 sm:px-8">
          <div data-a-intro className="max-w-3xl">
            <p className="eyebrow flex items-center gap-3 text-mozza">
              <span className="h-px w-8 bg-mozza" /> Base {VEGE_BASE} · {formatPrice(VEGETARIENNE.price)}
            </p>
            <h2 id="anatomie-titre" className="font-display mt-4 text-[clamp(2.8rem,7.4vw,7rem)] leading-[0.9]">
              La Végétarienne,
              <br />
              <em className="text-mozza">ingrédient par ingrédient.</em>
            </h2>
            <p className="mt-5 max-w-md text-cream/80">Faites défiler : la pizza se décompose sous vos yeux.</p>
          </div>

          <div className="relative mt-auto h-32 max-w-lg">
            <p data-a-cap="1" className="font-display invisible absolute bottom-0 rounded-2xl bg-night/80 px-5 py-4 text-[clamp(1.4rem,2.9vw,2.7rem)] leading-[1.04] sm:px-6">
              {WORDS[VEGE_COUNT] ?? VEGE_COUNT} ingrédients <em className="text-tomato-soft">sur une base {VEGE_BASE}.</em>
            </p>
            <p data-a-cap="2" className="font-display invisible absolute bottom-0 rounded-2xl bg-night/80 px-5 py-4 text-[clamp(1.4rem,2.9vw,2.7rem)] leading-[1.04] sm:px-6">
              {desktop ? 'Cliquez sur un ingrédient\u00a0:' : 'Touchez un ingrédient\u00a0:'} <em className="text-mozza">la carte montre les pizzas qui en ont.</em>
            </p>
            <p data-a-cap="3" className="font-display invisible absolute bottom-0 rounded-2xl bg-night/80 px-5 py-4 text-[clamp(1.4rem,2.9vw,2.7rem)] leading-[1.04] sm:px-6">
              {formatPrice(VEGETARIENNE.price)}, <em className="text-tomato-soft">à emporter ou en livraison.</em>
            </p>
          </div>
          <p className="mt-4 max-w-2xl text-[0.72rem] leading-snug text-cream/70">{DISCLOSURE}</p>
        </div>

        {/* final card */}
        <div
          data-a-final
          className="invisible absolute inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-6 sm:justify-end sm:px-8 sm:pb-10"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <FinalCard />
        </div>

        {/* progress */}
        <div className="pointer-events-none absolute right-4 top-1/2 hidden h-48 w-px -translate-y-1/2 bg-cream/15 sm:block" aria-hidden="true">
          <span data-a-progress className="absolute inset-0 origin-top bg-mozza" />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ fallback (no WebGL) ---------------------------- */

function AnatomyStatic({ animate }: { animate: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      if (!animate) return
      gsap.from('[data-piece]', {
        scale: 0.2,
        opacity: 0,
        y: 80,
        stagger: 0.04,
        duration: 1.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-piece-stage]', start: 'top 70%', once: true },
      })
      gsap.utils.toArray<HTMLElement>('[data-piece]').forEach((el) => {
        gsap.to(el, {
          y: () => -60 * Number(el.dataset.depth),
          ease: 'none',
          scrollTrigger: { trigger: '[data-piece-stage]', start: 'top bottom', end: 'bottom top', scrub: true },
        })
      })
    },
    { scope: ref },
  )
  const pieces = PIECES.filter((p) => p.layer === 'mid')
  return (
    <section ref={ref} id="anatomie" aria-labelledby="anatomie-titre" className="relative bg-night py-24 sm:py-32">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8">
        <p className="eyebrow flex items-center gap-3 text-mozza">
          <span className="h-px w-8 bg-mozza" /> Anatomie
        </p>
        <SplitReveal as="h2" id="anatomie-titre" className="font-display mt-4 text-[clamp(2.6rem,7vw,6.4rem)] leading-[0.92]">
          La Végétarienne, <em className="text-mozza">ingrédient par ingrédient.</em>
        </SplitReveal>
        <div data-piece-stage className="relative mt-12 aspect-[4/5] overflow-hidden rounded-[2rem] sm:aspect-[16/9]">
          <Image src={AI.explosion!.src} alt={AI.explosion!.alt} fill sizes="(min-width: 1600px) 1540px, 100vw" className="object-cover opacity-60" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgb(10_8_6/0.85)_100%)]" />
          {pieces.map((p, i) => {
            if (p.sprite === 'olive') return null
            const s = SPRITES[p.sprite as SpriteName]
            const g = GROUPS.find((x) => x.id === p.group)!
            return (
              <div
                key={i}
                data-piece
                data-depth={((i % 3) * 0.5 + 0.4).toFixed(1)}
                className="absolute"
                style={{ left: `${(p.u * 0.42 + 0.5) * 100}%`, top: `${(0.5 - p.v * 0.4) * 100}%`, width: `${p.size * 70}%`, maxWidth: s.w }}
              >
                <Image
                  src={s.src}
                  alt=""
                  width={s.w}
                  height={s.h}
                  sizes="(min-width: 1024px) 22vw, 40vw"
                  className="h-auto w-full -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_20px_30px_rgb(0_0_0/0.6)]"
                  style={{ rotate: `${p.rot ?? 0}rad` }}
                />
                {p.anchor && (
                  <button type="button" onClick={() => goToMenu(g.id)} className="anatomy-pill absolute left-4 top-0 whitespace-nowrap text-left">
                    <span className="block text-sm font-bold text-cream">{g.label}</span>
                    <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-mozza">{HINTS[g.id]}</span>
                  </button>
                )}
              </div>
            )
          })}
          <p className="absolute bottom-3 left-4 right-4 text-[0.68rem] leading-snug text-cream/65">{DISCLOSURE}</p>
        </div>
        <div className="mt-8 flex justify-end">
          <FinalCard />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------ shared final card ------------------------------ */

function FinalCard() {
  const item = VEGETARIENNE
  return (
    <article className="pointer-events-auto w-full max-w-[34rem] rounded-[1.75rem] border border-cream/12 bg-ink/95 p-4 shadow-[0_30px_80px_rgb(0_0_0/0.6)] sm:p-5">
      <div className="flex gap-4 sm:gap-5">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl sm:size-36">
          <Image src={REAL.vegetarienne!.src} alt={REAL.vegetarienne!.alt} fill sizes="144px" className="object-cover" />
          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-night/80 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wider text-cream">
            Photo réelle
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-faint">Base tomate</p>
          <h3 className="font-display mt-1 text-3xl leading-none sm:text-4xl">{item.name}</h3>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Composition">
            {item.ingredients.map((ing) => {
              const g = GROUPS.find((x) => x.action.type === 'ingredient' && x.action.value.toLowerCase() === ing.toLowerCase())
              return (
                <li key={ing}>
                  {g ? (
                    <button type="button" onClick={() => goToMenu(g.id)} className="rounded-full border border-cream/15 px-2.5 py-1 text-xs text-cream/85 transition-colors hover:border-mozza hover:text-mozza">
                      {ing}
                    </button>
                  ) : (
                    <span className="inline-block rounded-full border border-cream/15 px-2.5 py-1 text-xs text-cream/85">{ing}</span>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-xs text-faint">{SITE.everyPizza}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <p className="font-display text-4xl tabular-nums">{formatPrice(item.price)}</p>
        <button
          type="button"
          className="btn btn-primary ml-auto"
          onClick={(e) => {
            cart.add(item.id)
            flyToCart(e.currentTarget, REAL.vegetarienne!.src)
          }}
        >
          <Plus className="size-4" aria-hidden="true" /> Ajouter
        </button>
        <a href="#carte" className="btn btn-ghost px-4" aria-label="Voir toute la carte">
          <ArrowRight className="size-4" aria-hidden="true" />
        </a>
      </div>
    </article>
  )
}
