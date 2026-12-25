'use client'

import Image from 'next/image'
import { ArrowUpRight, Bike, Clock, MapPin, Navigation, Phone, Store } from 'lucide-react'
import { useState } from 'react'
import { ADDRESS_LINE, MAPS, SITE } from '@/data/site'
import { REAL } from '@/data/media'
import { InstagramGlyph } from '@/components/ui/Icons'
import { Magnetic } from '@/components/ui/Magnetic'
import { SplitReveal } from '@/components/animations/SplitReveal'

export function Visit() {
  const [map, setMap] = useState(false)
  const front = REAL.devanture!
  return (
    <section id="infos" aria-labelledby="infos-titre" className="relative overflow-hidden bg-ink py-28 sm:py-36">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8">
        <p className="eyebrow flex items-center gap-3 text-mozza">
          <span className="h-px w-8 bg-mozza" /> Nous trouver
        </p>
        <SplitReveal as="h2" id="infos-titre" className="font-display mt-5 text-[clamp(3rem,9vw,9rem)] leading-[0.86] tracking-[-0.02em]">
          Les Pennes-<br className="sm:hidden" />
          Mirabeau, <em className="text-mozza">17h–23h.</em>
        </SplitReveal>

        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="grid content-start gap-8">
            <address className="not-italic">
              <p className="flex items-start gap-3 text-xl">
                <MapPin className="mt-1 size-5 shrink-0 text-mozza" aria-hidden="true" />
                <span>
                  {SITE.address.street}
                  <br />
                  {SITE.address.postalCode} {SITE.address.city}
                </span>
              </p>
              <ul className="mt-6 grid gap-3">
                {SITE.phones.map((p) => (
                  <li key={p.tel}>
                    <a href={`tel:${p.tel}`} className="group inline-flex items-center gap-3 font-display text-[clamp(2rem,3.4vw,3rem)] leading-none">
                      <Phone className="size-5 text-mozza" aria-hidden="true" />
                      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
                        {p.display}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </address>

            <dl className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-3">
              {[
                { icon: Clock, t: 'Horaires', d: `${SITE.hours.days} · ${SITE.hours.label}` },
                { icon: Store, t: 'À emporter', d: 'Tous les soirs' },
                { icon: Bike, t: 'Livraison', d: `Dès ${SITE.delivery.minimum} € de commande` },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t} className="bg-ink p-5">
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-faint">
                    <Icon className="size-4 text-mozza" aria-hidden="true" /> {t}
                  </dt>
                  <dd className="mt-2 text-lg">{d}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-wrap gap-3">
              <Magnetic>
                <a href={MAPS.directions} target="_blank" rel="noopener noreferrer" className="btn btn-light h-14 px-6">
                  <span data-magnetic-inner className="inline-flex items-center gap-2">
                    <Navigation className="size-4" aria-hidden="true" /> Ouvrir l’itinéraire dans Google Maps
                  </span>
                </a>
              </Magnetic>
              <a href={SITE.instagram.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost h-14 px-6">
                <InstagramGlyph className="size-4" /> {SITE.instagram.handle}
                <ArrowUpRight className="size-4 text-faint" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <figure className="relative overflow-hidden rounded-[1.75rem]">
              <Image src={front.src} alt={front.alt} width={front.w} height={front.h} sizes="(min-width: 1024px) 26vw, (min-width: 640px) 40vw, 100vw" className="h-full w-full object-cover" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/85 to-transparent p-4 pt-12 text-[0.68rem] font-bold uppercase tracking-[0.2em]">
                {front.caption}
              </figcaption>
            </figure>
            <div className="relative min-h-[22rem] overflow-hidden rounded-[1.75rem] border border-line bg-coal">
              {map ? (
                <iframe
                  title={`Carte : AZZO PIZZERIA, ${ADDRESS_LINE}`}
                  src={MAPS.embed}
                  className="absolute inset-0 size-full border-0 grayscale-[0.3] invert-[0.92] hue-rotate-180"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-start justify-end gap-4 bg-[radial-gradient(circle_at_70%_30%,rgb(214_52_42/0.2),transparent_55%)] p-6">
                  <MapPin className="size-8 text-tomato-soft" aria-hidden="true" />
                  <p className="max-w-sm text-sm text-muted">{MAPS.consent}</p>
                  <button type="button" onClick={() => setMap(true)} className="btn btn-light">
                    Afficher la carte
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
