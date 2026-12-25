'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { FILM, frameTime } from '@/data/film'
import { AI } from '@/data/media'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { markBad } from '@/lib/media'
import { useFilmSource } from '@/hooks/useFilmSource'
import { useInView } from '@/hooks/useInView'
import { useConstrainedNetwork } from '@/hooks/useNetwork'
import { useReducedMotion } from '@/hooks/useMediaQuery'
import { SplitReveal } from '@/components/animations/SplitReveal'
import { CHEAPEST_PIZZA, PIZZAS } from '@/data/menu'
import { formatPrice } from '@/lib/format'

const START = FILM.shots[1]!.start + 0.03
const END = FILM.shots[1]!.end - 0.05
const WORD = 'FILANT'
// the captions state facts of the menu, counted from the data
const TOMATO = PIZZAS.filter((p) => p.category === 'tomate').length
const CREAM = PIZZAS.filter((p) => p.category === 'creme').length

export function CheesePull() {
  const reduce = useReducedMotion()
  const constrained = useConstrainedNetwork()
  if (reduce || constrained === true) return <CheeseStatic />
  return <CheeseScrub />
}

function CheeseScrub() {
  const section = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const word = useRef<HTMLSpanElement>(null)
  const pivot = useRef<HTMLSpanElement>(null)
  const nearby = useInView(section, '1400px 0px')
  const visible = useInView(section, '0px')
  const { source } = useFilmSource(nearby)
  const [shown, setShown] = useState(false)
  const target = useRef(START)

  // transform-origin inside the stem of the « I » so the zoom dives into the film, never into black
  useEffect(() => {
    const place = () => {
      const w = word.current
      const p = pivot.current
      if (!w || !p) return
      const wb = w.getBoundingClientRect()
      const pb = p.getBoundingClientRect()
      const scale = wb.width / w.offsetWidth || 1
      w.style.transformOrigin = `${((pb.left + pb.width / 2 - wb.left) / scale).toFixed(1)}px ${((pb.top + pb.height * 0.52 - wb.top) / scale).toFixed(1)}px`
    }
    place()
    document.fonts?.ready.then(place)
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [])

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: section.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const f = Math.min(1, Math.max(0, (self.progress - 0.2) / 0.76))
          target.current = START + f * (END - START)
        },
      })
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: section.current, start: 'top top', end: 'bottom bottom', scrub: 0.8 },
      })
      tl.fromTo(word.current, { scale: 1 }, { scale: 42, duration: 0.22, ease: 'power2.in' }, 0)
        .to('[data-knockout]', { opacity: 0, duration: 0.03 }, 0.19)
        .fromTo('[data-c-intro]', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.06 }, 0.03)
        .fromTo('[data-c-cap="1"]', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.27)
        .to('[data-c-cap="1"]', { autoAlpha: 0, y: -40, duration: 0.05 }, 0.46)
        .fromTo('[data-c-cap="2"]', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.5)
        .to('[data-c-cap="2"]', { autoAlpha: 0, y: -40, duration: 0.05 }, 0.7)
        .fromTo('[data-c-cap="3"]', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.74)
        .fromTo('[data-c-scrim]', { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.7)
        .fromTo('[data-c-ui]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, 0.2)
        .to('[data-c-film]', { scale: 1.08, duration: 0.8 }, 0.2)
    },
    { scope: section },
  )

  // frame-accurate scrubbing: ease toward the scroll target, seek only when the decoder is free
  useEffect(() => {
    const v = video.current
    if (!v || !visible) return
    let raf = 0
    let cur = target.current
    let last = performance.now()
    const loop = (now: number) => {
      // time-based easing: the film glides to the scroll position at the same pace on every screen
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      cur += (target.current - cur) * (1 - Math.exp(-dt * 7))
      const t = frameTime(cur)
      if (!v.seeking && v.readyState >= 1 && Math.abs(v.currentTime - t) > 0.5 / FILM.fps) {
        v.currentTime = t
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [visible, source])

  // iOS / Safari only paints seeked frames after one play() call
  const warm = () => {
    const v = video.current
    if (!v || v.dataset.warm) return
    v.dataset.warm = '1'
    v.currentTime = START
    v.play()
      .then(() => v.pause())
      .catch(() => {})
  }

  return (
    <section ref={section} id="fromage" aria-labelledby="fromage-titre" className="relative h-[360svh] bg-night">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div data-c-film className="absolute inset-0 will-change-transform">
          <Image src={AI.still!.src} alt="" fill sizes="100vw" className="object-cover" />
          {source && (
            <video
              ref={video}
              key={source.src}
              src={source.src}
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              aria-hidden="true"
              className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${shown ? 'opacity-100' : 'opacity-0'}`}
              onLoadedMetadata={warm}
              onSeeked={() => setShown(true)}
              onError={() => markBad(source.src)}
            />
          )}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgb(10_8_6/0.7)_100%)]" />
        <div data-c-scrim className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-night/95 via-night/75 to-transparent opacity-0" />

        {/* knockout: the film shows only through the letters, then the « I » swallows the screen */}
        <div data-knockout className="knockout absolute inset-0 grid place-items-center overflow-hidden bg-night">
          <span ref={word} className="font-display block whitespace-nowrap text-[clamp(4rem,23vw,26rem)] font-bold leading-none tracking-[-0.04em] text-white will-change-transform">
            {WORD.split('').map((l, i) => (
              <span key={i} ref={l === 'I' ? pivot : undefined}>
                {l}
              </span>
            ))}
          </span>
        </div>

        <div data-c-intro className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto max-w-[1600px] px-5 pt-28 sm:px-8">
          <p className="eyebrow flex items-center gap-3 text-mozza">
            <span className="h-px w-8 bg-mozza" /> Le film
          </p>
          <h2 id="fromage-titre" className="font-display mt-4 max-w-xl text-[clamp(2rem,4vw,3.4rem)] leading-[0.95]">
            Le fromage qui file, <em className="text-mozza">image par image.</em>
          </h2>
        </div>

        <div className="pointer-events-none absolute inset-0 z-10 mx-auto max-w-[1600px] px-5 sm:px-8">
          <p data-c-cap="1" className="font-display invisible absolute left-5 top-[22%] max-w-md text-[clamp(2.4rem,5.5vw,5rem)] leading-[0.95] [text-shadow:0_2px_30px_rgb(10_8_6/0.75)] sm:left-8">
            {TOMATO} pizzas <em className="text-mozza">base tomate.</em>
          </p>
          <p data-c-cap="2" className="font-display invisible absolute right-5 top-[30%] max-w-md text-right text-[clamp(2.4rem,5.5vw,5rem)] leading-[0.95] [text-shadow:0_2px_30px_rgb(10_8_6/0.75)] sm:right-8">
            {CREAM} pizzas <em className="text-mozza">base crème.</em>
          </p>
          <div data-c-cap="3" className="invisible absolute bottom-[20%] left-1/2 flex w-full -translate-x-1/2 flex-col items-center gap-7 px-5 text-center">
            <p className="font-display text-[clamp(2.4rem,6vw,5.6rem)] leading-[0.95]">
              Dès {formatPrice(CHEAPEST_PIZZA)} <em className="text-tomato-soft">la pizza.</em>
            </p>
            <a href="#carte" className="btn btn-light pointer-events-auto h-14 px-7 text-base">
              Voir la carte
            </a>
          </div>
        </div>

        <div data-c-ui className="pointer-events-none invisible absolute inset-x-0 bottom-0 z-10 mx-auto max-w-[1600px] px-5 pb-6 sm:px-8 sm:pb-8">
          <p className="max-w-[18rem] text-[0.75rem] leading-snug text-cream/70">{FILM.disclosure}</p>
        </div>
      </div>
    </section>
  )
}

function CheeseStatic() {
  return (
    <section id="fromage" aria-labelledby="fromage-titre" className="relative bg-night py-24 sm:py-32">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8">
        <p className="eyebrow flex items-center gap-3 text-mozza">
          <span className="h-px w-8 bg-mozza" /> Le film
        </p>
        <SplitReveal as="h2" id="fromage-titre" className="font-display mt-4 text-[clamp(2.4rem,6vw,5.4rem)] leading-[0.95]">
          Le fromage qui file. <em className="text-mozza">Dès {formatPrice(CHEAPEST_PIZZA)} la pizza.</em>
        </SplitReveal>
        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
          <p className="text-lg text-muted">
            {TOMATO} pizzas base tomate, {CREAM} pizzas base crème.
          </p>
          <a href="#carte" className="btn btn-light h-12 px-6">
            Voir la carte
          </a>
        </div>
        <figure className="relative mt-10 aspect-[16/9] overflow-hidden rounded-[2rem]">
          <Image src={AI.still!.src} alt={AI.still!.alt} fill sizes="(min-width: 1600px) 1540px, 100vw" className="object-cover" />
          <figcaption className="absolute bottom-3 left-4 text-[0.7rem] text-cream/70">{FILM.disclosure}</figcaption>
        </figure>
      </div>
    </section>
  )
}
