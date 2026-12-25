import { useRef } from 'react'
import { Phone } from 'lucide-react'
import { business } from '../data/business'
import { formatPrice, formulas, promos } from '../data/menu'
import { gsap, prefersReduced, useGSAP } from '../lib/motion'
import { Photo } from './Photo'

const stack = ['hawaienne', 'tahitienne', 'vegetarienne']

export function OffersSection() {
  const root = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      if (prefersReduced()) return
      const q = gsap.utils.selector(root)
      const mm = gsap.matchMedia()
      // Trois pizzas empilées qui se séparent au défilement.
      mm.add({ d: '(min-width: 1024px)', m: '(max-width: 1023px)' }, (c) => {
        const k = c.conditions!.d ? 62 : 46
        gsap
          .timeline({ scrollTrigger: { trigger: q('.offer-stack'), start: 'top 95%', end: 'bottom 30%', scrub: 0.8 } })
          .fromTo(q('.offer-0'), { xPercent: 0, rotate: -40 }, { xPercent: -k, rotate: 20, ease: 'none' }, 0)
          .fromTo(q('.offer-1'), { rotate: 30 }, { rotate: -30, ease: 'none' }, 0)
          .fromTo(q('.offer-2'), { xPercent: 0, rotate: 50 }, { xPercent: k, rotate: -10, ease: 'none' }, 0)
      })
      q('.offer-row').forEach((row) => {
        gsap.from(row.querySelector('.offer-line'), { scaleX: 0, transformOrigin: 'left', duration: 1.2, ease: 'power3.inOut', scrollTrigger: { trigger: row, start: 'top 88%' } })
        gsap.from(row.querySelector('.offer-price'), { yPercent: 105, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: row, start: 'top 88%' } })
      })
      gsap.from(q('.ticket'), { y: 90, rotate: (i) => (i ? 5 : -5), opacity: 0, duration: 1, stagger: 0.14, ease: 'power3.out', scrollTrigger: { trigger: q('.tickets'), start: 'top 82%' } })
      return () => mm.revert()
    },
    { scope: root },
  )

  return (
    <section ref={root} id="formules" aria-labelledby="formules-title" className="overflow-hidden bg-cerise">
      <div className="wrap py-20 lg:py-32">
        <div className="grid items-center gap-6 lg:grid-cols-2">
          <h2 id="formules-title" className="h-section" data-reveal>
            Les formules
          </h2>
          <div aria-hidden="true" className="offer-stack relative mx-auto h-[56vw] max-h-[24rem] w-full lg:h-[24vw]">
            {stack.map((s, i) => (
              <Photo key={s} name={`sig/${s}`} fallback={`/img/sig/${s}-s.webp 760w`} sizes="(min-width:1024px) 25vw, 58vw" alt="" width={760} height={740} className={`offer-${i} absolute inset-0 m-auto h-full w-auto object-contain ${i === 1 ? 'z-10' : ''}`} />
            ))}
          </div>
        </div>

        <ul className="mt-10 lg:mt-16">
          {formulas.map((f) => (
            <li key={f.name} className="offer-row relative">
              <span aria-hidden="true" className="offer-line absolute inset-x-0 top-0 h-[1.5px] bg-creme/40" />
              <div className="flex items-center justify-between gap-5 py-5 lg:py-6">
                <p className="display text-[clamp(1.6rem,3.9vw,3.6rem)] leading-[1.02]">
                  {f.count} {f.name}
                </p>
                <p className="flex-none overflow-hidden">
                  <span className="offer-price display num block text-[clamp(3.2rem,8.6vw,8rem)] leading-[0.95] whitespace-nowrap text-dore">{formatPrice(f.price)}&nbsp;€</span>
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="tickets mt-12 grid gap-5 lg:mt-16 lg:grid-cols-2 lg:gap-8">
          {promos.map((p) => (
            <div key={p.buy} className="ticket px-9 py-9 lg:px-14 lg:py-12">
              <p className="display text-[clamp(2.1rem,3.9vw,3.5rem)] text-cerise">{p.buy}</p>
              <p className="mt-3 text-[1.25rem] leading-snug font-semibold lg:text-[1.45rem]">= {p.get}</p>
            </div>
          ))}
        </div>
        <a href={business.phoneHref} className="btn btn-dore mt-10 max-sm:w-full lg:mt-14">
          <Phone size={19} aria-hidden="true" /> <span className="num">Commander au {business.phoneDisplay}</span>
        </a>
      </div>
    </section>
  )
}
