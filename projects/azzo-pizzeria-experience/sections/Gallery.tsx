'use client'

import Image from 'next/image'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { AI, REAL, type Photo } from '@/data/media'
import { lockScroll } from '@/components/providers/SmoothScroll'
import { SplitReveal } from '@/components/animations/SplitReveal'
import { gsap, useGSAP } from '@/lib/gsap'
import { trapTab } from '@/lib/focus'

const PHOTOS: Photo[] = [
  REAL.vegetarienne!,
  REAL.gratinee!,
  REAL.fourCuisson!,
  AI.still!,
  REAL.blanche!,
  REAL.fourSortie!,
  REAL.champignons!,
  REAL.boite!,
  AI.poster!,
  REAL.devanture!,
]

const KIND: Record<Photo['kind'], string> = { real: 'Photo réelle', illustration: 'Illustration', ai: 'Image IA' }

export function Gallery() {
  const ref = useRef<HTMLElement>(null)
  const [open, setOpen] = useState<number | null>(null)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.utils.toArray<HTMLElement>('[data-tile]').forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(18% 0% 18% 0% round 1.5rem)', y: 60 },
          { clipPath: 'inset(0% 0% 0% 0% round 1.5rem)', y: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } },
        )
      })
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="galerie" aria-labelledby="galerie-titre" className="relative bg-night py-28 sm:py-36">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="eyebrow flex items-center gap-3 text-mozza">
              <span className="h-px w-8 bg-mozza" /> Galerie
            </p>
            <SplitReveal as="h2" id="galerie-titre" className="font-display mt-5 text-[clamp(2.8rem,7vw,7rem)] leading-[0.9]">
              Du four <em className="text-mozza">à votre table.</em>
            </SplitReveal>
          </div>
          <p className="max-w-sm text-muted">Nos photos, prises chez AZZO, présentées à leur taille d’origine. Les images du film sont signalées.</p>
        </div>

        <ul className="mt-14 columns-2 gap-3 sm:gap-4 md:columns-3 xl:columns-4">
          {PHOTOS.map((p, i) => (
            <li key={p.src} className="mb-3 break-inside-avoid sm:mb-4">
              <button
                type="button"
                data-tile
                onClick={() => setOpen(i)}
                data-cursor="Agrandir"
                className="group relative block w-full overflow-hidden rounded-[1.5rem] bg-coal text-left"
              >
                <span className="sr-only">Agrandir : </span>
                <Image
                  src={p.src}
                  alt={p.alt}
                  width={p.w}
                  height={p.h}
                  sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                  className="mx-auto h-auto w-full transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                  style={{ maxWidth: p.kind === 'real' ? p.w : undefined }}
                />
                <span className="badge absolute left-2.5 top-2.5">{KIND[p.kind]}</span>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/85 to-transparent p-3 pt-10 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-ivory sm:text-[0.66rem] sm:tracking-[0.2em]">
                  {p.caption}
                </span>
                <ZoomIn className="absolute right-3 top-3 size-8 rounded-full bg-night/60 p-2 text-cream opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Lightbox photos={PHOTOS} index={open} onChange={setOpen} />
    </section>
  )
}

function Lightbox({ photos, index, onChange }: { photos: Photo[]; index: number | null; onChange: (i: number | null) => void }) {
  const titleId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const go = useCallback((d: number) => onChange(index === null ? null : (index + d + photos.length) % photos.length), [index, onChange, photos.length])

  const isOpen = index !== null
  useEffect(() => {
    if (!isOpen) return
    lockScroll(true)
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => {
      lockScroll(false)
      prev?.focus?.()
    }
  }, [isOpen])

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChange(null)
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (box.current) trapTab(e, box.current)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [index, go, onChange])

  const p = index === null ? null : photos[index]
  return (
    <AnimatePresence>
      {p && (
        <motion.div
          ref={box}
          className="fixed inset-0 z-[140] grid place-items-center bg-night/95 p-4 backdrop-blur-md sm:p-10"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onChange(null)}
        >
          <motion.figure
            key={p.src}
            className="relative flex max-h-full flex-col items-center"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={p.src}
              alt={p.alt}
              width={p.w}
              height={p.h}
              sizes={p.kind === 'real' ? `${p.w}px` : '90vw'}
              className="h-auto max-h-[78svh] w-auto rounded-2xl object-contain"
              style={{ maxWidth: p.kind === 'real' ? `min(${p.w}px, 92vw)` : 'min(92vw, 1600px)' }}
              priority
            />
            <figcaption id={titleId} className="mt-4 max-w-xl text-center text-sm text-muted">
              <span className="badge mr-2">{KIND[p.kind]}</span>
              {p.alt}
            </figcaption>
          </motion.figure>
          <div className="absolute right-4 top-4 flex gap-2 sm:right-8 sm:top-8">
            <button type="button" onClick={(e) => (e.stopPropagation(), go(-1))} className="grid size-12 place-items-center rounded-full border border-line bg-ink hover:bg-coal" aria-label="Photo précédente">
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={(e) => (e.stopPropagation(), go(1))} className="grid size-12 place-items-center rounded-full border border-line bg-ink hover:bg-coal" aria-label="Photo suivante">
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
            <button ref={closeRef} type="button" onClick={() => onChange(null)} className="grid size-12 place-items-center rounded-full bg-cream text-night" aria-label="Fermer">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
