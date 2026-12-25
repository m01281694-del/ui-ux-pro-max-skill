'use client'

import Image from 'next/image'
import { useRef } from 'react'
import { OFFERS } from '@/data/site'
import { REAL } from '@/data/media'
import { gsap, useGSAP } from '@/lib/gsap'
import { SplitReveal } from '@/components/animations/SplitReveal'

const PHOTOS = [REAL.fourSortie!, REAL.hero!]

export function Offers() {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.utils.toArray<HTMLElement>('[data-offer]').forEach((el, i) => {
        gsap.from(el, {
          y: 90,
          rotate: i ? 2 : -2,
          autoAlpha: 0,
          duration: 1.2,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        })
        const num = el.querySelector('[data-offer-num]')
        if (num) gsap.fromTo(num, { yPercent: 18 }, { yPercent: -18, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })
      })
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="offres" aria-labelledby="offres-titre" className="relative overflow-hidden bg-ink py-28 sm:py-36">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8">
        <p className="eyebrow flex items-center gap-3 text-mozza">
          <span className="h-px w-8 bg-mozza" /> Nos offres
        </p>
        <SplitReveal as="h2" id="offres-titre" className="font-display mt-5 max-w-4xl text-[clamp(2.8rem,6.4vw,6.4rem)] leading-[0.9]">
          Les petits plus <em className="text-mozza">d’AZZO.</em>
        </SplitReveal>
        <p className="mt-5 max-w-md text-muted">Parce que les bonnes pizzas se partagent. Mentionnez l’offre lors de votre commande.</p>

        <div className="mt-16 grid gap-6 lg:grid-cols-2">
          {OFFERS.map((o, i) => {
            const photo = PHOTOS[i]!
            return (
              <article
                key={o.id}
                data-offer
                className={`relative flex min-h-[26rem] flex-col justify-between overflow-hidden rounded-[2rem] p-8 sm:p-10 ${i === 0 ? 'bg-tomato text-ivory' : 'bg-mozza text-night'}`}
              >
                {/* decorative figure drawn by CSS (::before), so it is neither read nor counted as text */}
                <span
                  data-offer-num
                  data-num={o.count}
                  aria-hidden="true"
                  className={`offer-num font-display pointer-events-none absolute -bottom-[0.18em] right-[0.04em] text-[clamp(14rem,30vw,26rem)] leading-none ${i === 0 ? 'text-ivory/15' : 'text-night/12'}`}
                />
                <div className="relative">
                  <p className={`eyebrow ${i === 0 ? 'text-ivory' : 'text-night/80'}`}>{o.count} pizzas</p>
                  <h3 className="font-display mt-4 max-w-sm text-[clamp(2.2rem,3.6vw,3.4rem)] leading-[0.95]">{o.title}</h3>
                  <p className="font-display mt-2 max-w-sm text-[clamp(1.6rem,2.6vw,2.4rem)] italic leading-tight">→ {o.reward}</p>
                  {o.note && <p className={`mt-3 text-sm font-semibold ${i === 0 ? 'text-ivory' : 'text-night/80'}`}>{o.note}</p>}
                </div>
                <figure className="relative mt-10 w-36 rotate-[-4deg] self-start overflow-hidden rounded-2xl shadow-2xl sm:w-44">
                  <Image src={photo.src} alt={photo.alt} width={photo.w} height={photo.h} sizes="176px" className="h-auto w-full" />
                </figure>
              </article>
            )
          })}
        </div>
        <p className="mt-6 text-sm text-faint">Offres communiquées par l’établissement, à confirmer lors de la commande.</p>
      </div>
    </section>
  )
}
