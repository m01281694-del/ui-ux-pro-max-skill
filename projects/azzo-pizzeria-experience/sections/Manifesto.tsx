'use client'

import { useRef } from 'react'
import { ScrubWords } from '@/components/animations/ScrubWords'
import { SplitReveal } from '@/components/animations/SplitReveal'
import { Marquee } from '@/components/animations/Marquee'
import { CHEAPEST_PIZZA, PIZZA_COUNT } from '@/data/menu'
import { SITE } from '@/data/site'
import { gsap, useGSAP } from '@/lib/gsap'

const STATS = [
  { value: PIZZA_COUNT, label: 'pizzas à la carte', suffix: '' },
  { value: CHEAPEST_PIZZA / 100, label: 'la pizza', suffix: ' €', prefix: 'dès ' },
  { value: 7, label: 'ouvert tous les soirs', suffix: 'j/7' },
  { value: 17, label: 'à emporter ou en livraison', suffix: 'h–23h' },
]

export function Manifesto() {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      ref.current!.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
        const end = Number(el.dataset.count)
        const o = { v: 0 }
        gsap.to(o, {
          v: end,
          duration: 1.6,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          onUpdate: () => {
            el.textContent = String(Math.round(o.v))
          },
        })
      })
    },
    { scope: ref },
  )

  return (
    <section ref={ref} id="manifeste" aria-labelledby="manifeste-titre" className="relative overflow-hidden bg-night pt-28 sm:pt-40">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.32fr)_minmax(0,1fr)]">
          <div>
            <p className="eyebrow flex items-center gap-3 text-mozza">
              <span className="h-px w-8 bg-mozza" /> Manifeste
            </p>
            <SplitReveal as="h2" id="manifeste-titre" className="font-display mt-5 text-[clamp(2.4rem,4.2vw,3.8rem)] leading-[0.95]">
              Une pizza, <em className="text-tomato-soft">tous les soirs.</em>
            </SplitReveal>
          </div>
          <ScrubWords
            className="font-display text-[clamp(1.9rem,4.4vw,4.4rem)] leading-[1.06] tracking-[-0.015em]"
            accent={['généreuses', 'croustillantes', 'l’Italie']}
            text="Des pizzas généreuses et croustillantes, à savourer tous les soirs. Base tomate ou base crème, et sur chacune des olives dénoyautées et de l’origan : le goût de l’Italie à chaque bouchée."
          />
        </div>

        <dl className="mt-24 grid grid-cols-2 border-t border-line lg:grid-cols-4">
          {STATS.map((s, i) => (
            <div key={s.label} className={`flex flex-col gap-2 border-line py-8 pr-4 ${i % 2 === 1 ? 'pl-5 sm:pl-8' : ''} ${i > 0 ? 'lg:border-l lg:pl-8' : ''} ${i % 2 === 1 ? 'border-l' : ''}`}>
              <dt className="order-2 text-sm text-muted">{s.label}</dt>
              <dd className="order-1 whitespace-nowrap font-display text-[clamp(2.6rem,4.6vw,5rem)] leading-none">
                {s.prefix && <span className="text-[0.45em] italic text-faint">{s.prefix}</span>}
                <span data-count={s.value}>{s.value}</span>
                <span className="text-mozza">{s.suffix}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-16 border-y border-line py-6" aria-hidden="true">
        <Marquee>
          {['Base tomate', 'Base crème', 'Olives dénoyautées & origan', 'À emporter', `Livraison dès ${SITE.delivery.minimum} €`, `${SITE.hours.days} · ${SITE.hours.label}`].map((t) => (
            <span key={t} className="flex items-center">
              <span className="font-display px-8 text-[clamp(2rem,4.5vw,4rem)] italic text-outline">{t}</span>
              <span className="size-2.5 rounded-full bg-tomato" />
            </span>
          ))}
        </Marquee>
      </div>
    </section>
  )
}
