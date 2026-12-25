'use client'

import dynamic from 'next/dynamic'
import { ArrowDown, Pause, Phone, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FILM } from '@/data/film'
import { SITE } from '@/data/site'
import { gsap, useGSAP } from '@/lib/gsap'
import { markBad } from '@/lib/media'
import { useIntroDone } from '@/lib/intro'
import { useFilmSource } from '@/hooks/useFilmSource'
import { useInView } from '@/hooks/useInView'
import { useAfterIdle } from '@/hooks/useAfterIdle'
import { useConstrainedNetwork } from '@/hooks/useNetwork'
import { useReducedMotion, useIsDesktop } from '@/hooks/useMediaQuery'
import { useWebGL } from '@/hooks/useWebGL'
import { Magnetic } from '@/components/ui/Magnetic'

const EmberField = dynamic(() => import('@/components/3d/EmberField'), { ssr: false })

const SHOTS = [
  { title: 'Le goût de l’Italie', sub: 'Plan 1 · La pizza' },
  { title: 'à chaque bouchée.', sub: 'Plan 2 · Le fromage file' },
  { title: 'Généreuses & croustillantes.', sub: 'Plan 3 · Bord doré' },
]

const sq = FILM.posters.square
const wd = FILM.posters.wideSet
const srcset = (name: string, sizes: readonly number[], ext: string) => sizes.map((w) => `/img/${name}-${w}.${ext} ${w}w`).join(', ')

export function Hero() {
  const section = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  const timecode = useRef<HTMLSpanElement>(null)
  const reduce = useReducedMotion()
  const desktop = useIsDesktop()
  const webgl = useWebGL()
  const introDone = useIntroDone()
  // the embers (three.js) start once the page has settled: never during hydration or the opening card
  const settled = useAfterIdle(introDone)
  const inView = useInView(section, '0px')
  const constrained = useConstrainedNetwork()
  // the visitor can still choose to play the film (reduced motion, data saver)
  const [optIn, setOptIn] = useState(false)
  // null until the browser is known (server render / hydration)
  const allowAuto: boolean | null = optIn ? true : constrained === null ? null : !reduce && !constrained
  const { source } = useFilmSource(allowAuto !== false)
  const [shot, setShot] = useState(0)
  const [userPaused, setUserPaused] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)

  // play / pause with visibility and user choice
  useEffect(() => {
    const v = video.current
    if (!v || !source || !ready) return
    const want = inView && !userPaused && allowAuto !== false && !document.hidden
    if (want) {
      v.play().catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') window.setTimeout(() => v.play().catch(() => {}), 120)
      })
    } else v.pause()
  }, [inView, userPaused, allowAuto, source, ready])

  // shot tracking → captions + progress bars (no React work per frame)
  useEffect(() => {
    const v = video.current
    if (!v) return
    let raf = 0
    let current = -1
    const loop = () => {
      const t = v.currentTime
      const idx = t < FILM.shots[1]!.start ? 0 : t < FILM.shots[2]!.start ? 1 : 2
      if (idx !== current) {
        current = idx
        setShot(idx)
      }
      FILM.shots.forEach((s, i) => {
        const el = bars.current[i]
        if (!el) return
        const f = i < idx ? 1 : i > idx ? 0 : (t - s.start) / (s.end - s.start)
        el.style.transform = `scaleX(${Math.min(1, Math.max(0, f)).toFixed(4)})`
      })
      if (timecode.current) {
        const frames = Math.floor((t % 1) * 24)
        timecode.current.textContent = `00:00:${String(Math.floor(t)).padStart(2, '0')}:${String(frames).padStart(2, '0')}`
      }
      raf = requestAnimationFrame(loop)
    }
    if (playing) raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing])

  const onError = useCallback(() => {
    if (source) markBad(source.src)
    setReady(false)
  }, [source])

  const jump = (i: number) => {
    const v = video.current
    if (!v) return
    v.currentTime = FILM.shots[i]!.start + 0.02
    if (userPaused) setUserPaused(false)
    if (allowAuto === false) setOptIn(true)
  }

  // entrance once the title card is gone
  useGSAP(
    () => {
      if (!introDone) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      tl.from('[data-hero-media]', { scale: 1.18, duration: 2.6, ease: 'power3.out' }, 0)
        .from('[data-letter]', { yPercent: 105, duration: 1.5, stagger: 0.07 }, 0.15)
        .from('[data-hero-fade]', { y: 26, autoAlpha: 0, duration: 1.1, stagger: 0.08 }, 0.55)
    },
    { scope: section, dependencies: [introDone] },
  )

  // scroll-out: the film pushes in and darkens, the title lifts away
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const tl = gsap.timeline({ scrollTrigger: { trigger: section.current, start: 'top top', end: 'bottom top', scrub: 0.4 } })
      tl.to('[data-hero-zoom]', { scale: 1.14, ease: 'none' }, 0)
        .to('[data-hero-shade]', { opacity: 0.85, ease: 'none' }, 0)
        .to('[data-hero-title]', { yPercent: -34, ease: 'none' }, 0)
        .to('[data-hero-ui]', { y: -80, autoAlpha: 0, ease: 'none' }, 0)
    },
    { scope: section },
  )

  return (
    <section ref={section} id="top" aria-label="AZZO PIZZERIA" className="grain relative h-[100svh] min-h-[600px] overflow-hidden bg-night">
      <div data-hero-zoom className="absolute inset-0 will-change-transform">
        <div data-hero-media className="absolute inset-0">
          <picture>
            <source media="(max-aspect-ratio: 4/5)" type="image/avif" srcSet={srcset('film-poster-sq', sq, 'avif')} sizes="100vw" />
            <source media="(max-aspect-ratio: 4/5)" type="image/webp" srcSet={srcset('film-poster-sq', sq, 'webp')} sizes="100vw" />
            <source type="image/avif" srcSet={srcset('film-poster', wd, 'avif')} sizes="100vw" />
            <source type="image/webp" srcSet={srcset('film-poster', wd, 'webp')} sizes="100vw" />
            <img
              src="/img/film-poster.jpg"
              alt=""
              width={2016}
              height={1152}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          </picture>
          {source && allowAuto !== false && (
            <video
              ref={video}
              key={source.src}
              className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${playing ? 'opacity-100' : 'opacity-0'}`}
              src={source.src}
              muted
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
              aria-hidden="true"
              onCanPlay={() => setReady(true)}
              onPlaying={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={onError}
            />
          )}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-night/70 via-transparent to-night/90" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgb(10_8_6/0.75)_100%)]" />
      <div data-hero-shade className="pointer-events-none absolute inset-0 bg-night opacity-0" />
      {webgl && !reduce && settled && (
        <div className="ember-in pointer-events-none absolute inset-0 mix-blend-screen">
          <EmberField active={inView} dense={desktop} />
        </div>
      )}

      <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col px-5 pb-6 pt-24 sm:px-8 sm:pb-8">
        <div data-hero-ui className="mt-auto grid items-end gap-8 lg:mb-6 lg:grid-cols-[1fr_auto]">
          <div className="max-w-2xl">
            <p data-hero-fade className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-cream/80">
              <span className="tricolor inline-block h-[3px] w-8 rounded-full" />
              Pizzeria · Les Pennes-Mirabeau
            </p>
            <p data-hero-fade className="relative mt-4 h-[2.2em] overflow-hidden font-display text-[clamp(2.2rem,5.4vw,4.8rem)] italic leading-[1.05]">
              {SHOTS.map((s, i) => (
                <span
                  key={s.title}
                  className="absolute inset-x-0 bottom-0 block transition-[transform,opacity] duration-[900ms] ease-[var(--ease-out-expo)]"
                  style={{ transform: `translateY(${(i - shot) * 110}%)`, opacity: i === shot ? 1 : 0 }}
                  aria-hidden={i !== shot}
                >
                  {s.title}
                </span>
              ))}
            </p>
            <p data-hero-fade className="mt-3 max-w-md text-base text-cream/80 sm:text-lg">
              {SITE.tagline} Ouvert {SITE.hours.days}, {SITE.hours.label}.
            </p>
            <div data-hero-fade className="mt-7 flex flex-wrap items-center gap-3">
              <Magnetic>
                <a href="#carte" className="btn btn-primary h-14 px-7 text-base shadow-[0_0_40px_rgb(214_52_42/0.35)]" data-cursor="La carte">
                  <span data-magnetic-inner>Commander</span>
                </a>
              </Magnetic>
              <Magnetic>
                <a href={`tel:${SITE.phones[0].tel}`} className="btn btn-ghost h-14 px-6 text-base backdrop-blur-sm">
                  <span data-magnetic-inner className="inline-flex items-center gap-2">
                    <Phone className="size-4 text-mozza" aria-hidden="true" /> {SITE.phones[0].display}
                  </span>
                </a>
              </Magnetic>
            </div>
          </div>

          {/* film controls: three shots, like a reel */}
          <div data-hero-fade className="w-full max-w-sm justify-self-start lg:justify-self-end">
            <div className="flex items-center justify-between text-[0.7rem] font-bold uppercase tracking-[0.2em] text-cream/70">
              <span>{SHOTS[shot]?.sub}</span>
              <span ref={timecode} className="tabular-nums text-cream/65">
                00:00:00:00
              </span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (allowAuto === false) {
                    setOptIn(true)
                    setUserPaused(false)
                  } else setUserPaused((p) => !p)
                }}
                className="grid size-10 shrink-0 place-items-center rounded-full border border-cream/30 bg-night/30 backdrop-blur transition-colors hover:bg-cream/10"
                aria-label={playing ? 'Mettre le film en pause' : 'Lire le film'}
              >
                {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
              </button>
              {FILM.shots.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => jump(i)}
                  className="group flex h-10 flex-1 items-center"
                  aria-label={`Aller au ${SHOTS[i]?.sub.toLowerCase()}`}
                >
                  <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-cream/20 transition-[height] group-hover:h-[5px]">
                    <span
                      ref={(el) => {
                        bars.current[i] = el
                      }}
                      className="absolute inset-0 origin-left scale-x-0 bg-mozza"
                    />
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[0.68rem] text-cream/65">{FILM.disclosure}</p>
          </div>
        </div>

        <h1 data-hero-title className="pointer-events-none relative -mb-[0.08em] mt-6 select-none font-display leading-[0.78] will-change-transform">
          <span className="sr-only">AZZO PIZZERIA — pizzeria aux Pennes-Mirabeau. {SITE.slogan}</span>
          <span aria-hidden="true" className="flex w-full justify-between text-[clamp(6.5rem,30.5vw,32rem)] font-semibold tracking-[-0.045em] text-cream">
            {'AZZO'.split('').map((l, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.02em]">
                <span data-letter className="inline-block">
                  {l}
                </span>
              </span>
            ))}
          </span>
        </h1>
        <a
          href="#manifeste"
          data-hero-fade
          className="absolute bottom-[42%] right-5 hidden flex-col items-center gap-3 text-[0.65rem] font-bold uppercase tracking-[0.3em] text-cream/60 [writing-mode:vertical-rl] sm:right-8 md:flex"
        >
          Défiler
          <span className="scroll-cue block h-14 w-px bg-cream/50" />
          <ArrowDown className="size-3.5 [writing-mode:horizontal-tb]" aria-hidden="true" />
        </a>
      </div>
    </section>
  )
}
