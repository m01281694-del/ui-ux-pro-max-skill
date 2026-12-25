'use client'

import Image from 'next/image'
import { useRef } from 'react'
import { AI, REAL, STORY_PHOTOS, type Photo } from '@/data/media'
import { SITE } from '@/data/site'
import { gsap, useGSAP } from '@/lib/gsap'
import { useIsDesktop, useReducedMotion } from '@/hooks/useMediaQuery'
import { SplitReveal } from '@/components/animations/SplitReveal'

type Chapter = { n: string; title: string; accent: string; text: string; photos: Photo[] }

const CHAPTERS: Chapter[] = [
  {
    n: '01',
    title: 'La pâte',
    accent: 'la base de tout.',
    text: 'Une pâte étalée, garnie, puis cuite jusqu’à ce que le bord gonfle et dore.',
    photos: [STORY_PHOTOS.dough!],
  },
  {
    n: '02',
    title: 'Les ingrédients',
    accent: 'tomate ou crème.',
    text: `Base tomate ou base crème, puis la garniture de la recette. ${SITE.everyPizza}`,
    photos: [STORY_PHOTOS.sauce!],
  },
  {
    n: '03',
    title: 'La préparation',
    accent: 'selon la carte.',
    text: 'Chaque pizza suit sa recette. Une envie en plus ? Ajoutez un ingrédient : supplément 1 €.',
    photos: [STORY_PHOTOS.stretch!],
  },
  {
    n: '04',
    title: 'La cuisson',
    accent: 'au four.',
    text: 'Jusqu’à ce que le fromage fonde et que le bord soit doré. Du four à votre table.',
    photos: [REAL.fourCuisson!, REAL.fourSortie!],
  },
  {
    n: '05',
    title: 'La dégustation',
    accent: 'tous les soirs.',
    text: `À emporter, ou livrée dès ${SITE.delivery.minimum} € de commande. ${SITE.hours.days}, ${SITE.hours.label}.`,
    photos: [AI.still!],
  },
]

const BADGE: Record<Photo['kind'], string> = {
  real: 'Photo réelle · AZZO',
  illustration: 'Photo d’illustration',
  ai: 'Image générée par IA',
}

function ChapterMedia({ photos, horizontal }: { photos: Photo[]; horizontal: boolean }) {
  if (photos[0]?.kind === 'real') {
    // real AZZO photos: shown at (at most) their native size, never stretched
    return (
      <div className="grid grid-cols-2 items-end gap-3 sm:gap-4">
        {photos.map((p, i) => (
          <figure key={p.src} className={`relative overflow-hidden rounded-2xl ${i === 1 ? 'translate-y-6' : ''}`} style={{ maxWidth: p.w }}>
            <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes={`${p.w}px`} className="h-auto w-full" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/80 to-transparent p-3 text-[0.7rem] font-bold uppercase tracking-[0.2em]">
              {p.caption}
            </figcaption>
          </figure>
        ))}
        <span className="badge col-span-2 mt-8 justify-self-start">{BADGE.real}</span>
      </div>
    )
  }
  const p = photos[0]!
  return (
    <figure className={`relative overflow-hidden rounded-[1.75rem] ${horizontal ? 'h-[62svh]' : 'aspect-[4/5] sm:aspect-[16/10]'} w-full`}>
      <div data-img className="absolute -inset-x-[12%] inset-y-0">
        <Image src={p.src} alt={p.alt} fill sizes={horizontal ? '50vw' : '100vw'} className="object-cover" />
      </div>
      <span className="badge absolute bottom-3 left-3">{BADGE[p.kind]}</span>
    </figure>
  )
}

export function Story() {
  const section = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const desktop = useIsDesktop()
  const reduce = useReducedMotion()
  const horizontal = desktop && !reduce

  useGSAP(
    () => {
      if (!horizontal || !track.current) return
      const distance = () => track.current!.scrollWidth - window.innerWidth
      // a little less scroll than track: the chapters glide by without dragging on
      const length = () => distance() * 0.82
      // one chapter at a time: every panel is one screen wide, the one in the middle is lit, its neighbours dim
      const panels = gsap.utils.toArray<HTMLElement>('[data-chapter]', track.current)
      const light = () => {
        const x = Number(gsap.getProperty(track.current, 'x')) || 0
        const w = window.innerWidth
        panels.forEach((el, i) => {
          const d = Math.abs(i + x / w)
          el.style.opacity = (1 - Math.min(1, Math.max(0, (d - 0.18) / 0.5)) * 0.85).toFixed(3)
        })
      }
      const scroll = gsap.to(track.current, {
        x: () => -distance(),
        ease: 'none',
        onUpdate: light,
        scrollTrigger: {
          trigger: section.current,
          start: 'top top',
          end: () => `+=${length()}`,
          pin: true,
          scrub: 1.2,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      })
      // inner parallax: photos drift against the scroll direction
      gsap.utils.toArray<HTMLElement>('[data-img]', track.current).forEach((img) => {
        gsap.fromTo(
          img,
          { xPercent: -8 },
          {
            xPercent: 8,
            ease: 'none',
            scrollTrigger: { trigger: img, containerAnimation: scroll, start: 'left right', end: 'right left', scrub: true },
          },
        )
      })
      gsap.utils.toArray<HTMLElement>('[data-chapter-title]', track.current).forEach((el) => {
        gsap.from(el, {
          yPercent: 40,
          autoAlpha: 0,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, containerAnimation: scroll, start: 'left 92%', end: 'left 40%', scrub: true },
        })
      })
      gsap.to('[data-story-progress]', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: section.current, start: 'top top', end: () => `+=${length()}`, scrub: true },
      })
      light()
      // back to the stacked layout (narrow window): no panel stays dimmed
      return () => panels.forEach((el) => el.style.removeProperty('opacity'))
    },
    { scope: section, dependencies: [horizontal], revertOnUpdate: true },
  )

  return (
    <section ref={section} id="histoire" aria-labelledby="histoire-titre" className="relative overflow-hidden bg-ink">
      <div
        ref={track}
        className={horizontal ? 'flex h-[100svh] w-max items-center' : 'grid gap-32 px-5 py-32 sm:px-8 sm:py-44'}
      >
        <div data-chapter className={horizontal ? 'flex h-full w-screen shrink-0 flex-col justify-center px-[8vw] will-change-[opacity]' : 'max-w-3xl'}>
          <p className="eyebrow flex items-center gap-3 text-mozza">
            <span className="h-px w-8 bg-mozza" /> Histoire
          </p>
          <SplitReveal as="h2" id="histoire-titre" className="font-display mt-5 text-[clamp(2.8rem,6vw,6.6rem)] leading-[0.9]">
            De la pâte <em className="text-mozza">à la dégustation.</em>
          </SplitReveal>
          <p className="mt-6 max-w-md text-lg text-muted">
            Cinq étapes, du plan de travail à votre table. {horizontal ? 'Continuez de défiler : une étape par écran.' : ''}
          </p>
        </div>

        {CHAPTERS.map((c) => (
          <article
            key={c.n}
            data-chapter
            className={horizontal ? 'grid h-full w-screen shrink-0 grid-cols-[1fr_1.1fr] items-center gap-[6vw] px-[8vw] will-change-[opacity]' : 'grid gap-10 lg:grid-cols-2 lg:items-center'}
            aria-labelledby={`chap-${c.n}`}
          >
            <div data-chapter-title>
              <p className="font-display text-[clamp(3.6rem,9vw,8.5rem)] leading-none text-outline">{c.n}</p>
              <h3 id={`chap-${c.n}`} className="font-display mt-2 text-[clamp(2.2rem,4vw,3.8rem)] leading-[0.95]">
                {c.title}, <em className="text-mozza">{c.accent}</em>
              </h3>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">{c.text}</p>
            </div>
            <ChapterMedia photos={c.photos} horizontal={horizontal} />
          </article>
        ))}
      </div>
      {horizontal && (
        <div className="pointer-events-none absolute inset-x-[6vw] bottom-8 h-px bg-cream/15" aria-hidden="true">
          <span data-story-progress className="absolute inset-0 origin-left scale-x-0 bg-mozza" />
        </div>
      )}
    </section>
  )
}
