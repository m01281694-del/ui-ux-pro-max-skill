import { useRef } from 'react'
import { gallery } from '../data/gallery'
import { gsap, ScrollTrigger, useGSAP } from '../lib/motion'
import { Photo, webp } from './Photo'

/** Bande horizontale : défile avec la page sur ordinateur, au doigt sur mobile et tablette. */
export function GallerySection() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLUListElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const el = track.current!
        const sec = root.current!
        // La section est aussi haute que la bande est longue ; l'écran reste collé par CSS (position: sticky).
        const dist = () => el.scrollWidth - document.documentElement.clientWidth
        const size = () => void (sec.style.height = `calc(max(100svh, 40rem) + ${dist()}px)`)
        size()
        ScrollTrigger.addEventListener('refreshInit', size)
        const move = gsap.to(el, {
          x: () => -dist(),
          ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
        })
        gsap.utils.toArray<HTMLElement>('.gal-img:not(.entier)', el).forEach((im) =>
          gsap.fromTo(im, { xPercent: -7 }, { xPercent: 7, ease: 'none', scrollTrigger: { trigger: im.closest('.gal-frame'), containerAnimation: move, start: 'left right', end: 'right left', scrub: true } }),
        )
        return () => {
          ScrollTrigger.removeEventListener('refreshInit', size)
          sec.style.height = ''
        }
      })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section ref={root} id="galerie" aria-labelledby="galerie-title" className="relative bg-charbon">
      <div className="flex flex-col overflow-hidden py-24 lg:sticky lg:top-0 lg:h-svh lg:min-h-[40rem] lg:pt-24 lg:pb-10">
      <ul ref={track} tabIndex={0} aria-label="Photos" className="tabs flex snap-x scroll-px-5 gap-5 overflow-x-auto px-5 lg:h-full lg:w-max lg:snap-none lg:gap-10 lg:overflow-visible lg:px-16 motion-reduce:lg:w-auto motion-reduce:lg:overflow-x-auto">
        <li className="flex flex-none snap-start flex-col justify-center max-lg:w-[78vw] max-lg:max-w-sm lg:pr-10">
          <h2 id="galerie-title" className="h-section">
            Côté
            <br />
            braise
          </h2>
          <p className="mt-6 max-w-[30ch] text-lg text-creme/85">Le comptoir, l’enseigne, le feu. Et l’envie de s’attabler.</p>
        </li>
        {gallery.map((g) => (
          <li key={g.src} className="flex-none snap-center lg:h-full">
            <figure className="flex h-full flex-col max-lg:justify-end lg:[padding-top:var(--y)]" style={{ '--y': `calc(${g.y} * (100svh - 12rem))` } as object}>
              <div className={`gal-frame overflow-hidden ${g.w > g.h * 2 ? 'max-lg:w-[86vw]' : g.w > g.h ? 'max-lg:w-[84vw]' : 'max-lg:w-[70vw]'} max-lg:max-w-xl lg:h-[calc(var(--s)*(100svh-12rem))]`} style={{ aspectRatio: `${g.w * (g.authentic ? 1 : 0.9)} / ${g.h}`, '--s': g.size } as object}>
                <Photo
                  name={`photo/${g.src}`}
                  fallback={webp(`photo/${g.src}`, g.src === 'enseigne' ? 760 : g.src === 'comptoir' ? 520 : g.src === 'chevre' ? 600 : g.w > g.h ? 800 : 600, g.w)}
                  sizes={`(min-width:1024px) calc(${((g.size * g.w * (g.authentic ? 1 : 1.16)) / g.h).toFixed(2)} * (100vh - 12rem)), (max-width:767px) 70vw, 36rem`}
                  width={g.w}
                  height={g.h}
                  alt={g.alt}
                  className={`gal-img size-full object-cover ${g.authentic ? 'entier' : 'lg:scale-[1.16] motion-reduce:lg:scale-100'}`}
                />
              </div>
              <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6">
                <span className="display text-[1.35rem]">{g.caption}</span>
                <span className={`text-[0.9rem] ${g.authentic ? 'font-semibold text-dore' : 'text-creme/75'}`}>{g.authentic ? 'Photo du restaurant' : 'Photo d’illustration'}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      </div>
    </section>
  )
}
