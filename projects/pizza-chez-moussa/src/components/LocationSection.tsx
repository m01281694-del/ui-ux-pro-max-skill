import { useState } from 'react'
import { MapPin, Navigation, Phone } from 'lucide-react'
import { business } from '../data/business'

export function LocationSection() {
  const [map, setMap] = useState(false)
  return (
    <section id="nous-trouver" aria-labelledby="trouver-title" className="bg-grenat">
      <div className="wrap grid gap-12 py-24 lg:grid-cols-12 lg:gap-12 lg:py-36">
        <div className="lg:col-span-6">
          <h2 id="trouver-title" className="h-section" data-reveal>
            On vous attend
          </h2>
          <address className="mt-8 not-italic lg:mt-12" data-reveal>
            <p className="display text-[clamp(1.2rem,6vw,1.7rem)] lg:text-[clamp(1.7rem,3vw,2.7rem)] leading-[1.1]">
              {business.street}
              <br />
              {business.postalCode} {business.city}
            </p>
            <a href={business.phoneHref} className="fil-link always display num mt-6 inline-block text-[clamp(1.9rem,10.2vw,2.6rem)] lg:text-[clamp(2.6rem,4.8vw,4.2rem)] whitespace-nowrap text-dore">
              {business.phoneDisplay}
            </a>
          </address>
          <dl className="mt-10 grid max-w-xl gap-x-10 gap-y-6 sm:grid-cols-2" data-reveal>
            <div>
              <dt className="font-semibold text-dore">Horaires</dt>
              <dd className="mt-1">{business.hours.text ?? 'Appelez-nous pour connaître les horaires du jour.'} {business.hours.text && 'Les jours fériés, appelez avant de venir.'}</dd>
            </div>
            <div>
              <dt className="font-semibold text-dore">Service</dt>
              <dd className="mt-1">Sur place et à emporter. Commande par téléphone.</dd>
            </div>
          </dl>
          <div className="mt-10 flex flex-wrap gap-3" data-reveal>
            <a href={business.phoneHref} className="btn btn-dore max-sm:w-full">
              <Phone size={18} aria-hidden="true" /> Nous appeler
            </a>
            <a href={business.directionsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ligne max-sm:w-full">
              <Navigation size={18} aria-hidden="true" /> Itinéraire
              <span className="sr-only">(nouvel onglet)</span>
            </a>
          </div>
        </div>
        <div className="flex flex-col bg-charbon lg:col-span-6">
          <img src="/img/photo/enseigne.webp" srcSet="/img/photo/enseigne-s.webp 760w, /img/photo/enseigne.webp 1533w" sizes="(min-width:1024px) 46vw, 92vw" width={1533} height={457} alt="L’enseigne lumineuse de Pizza chez Moussa, la nuit" loading="lazy" decoding="async" className="h-auto w-full" />
          <div className="relative min-h-[22rem] flex-1 overflow-hidden">
            {map ? (
              <iframe src={business.mapsEmbedUrl} title="Carte Google : Pizza chez Moussa, 129 avenue de Saint-Antoine, Marseille" className="absolute inset-0 size-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            ) : (
              <div className="flex h-full flex-col justify-between gap-10 p-6 lg:p-10">
                <p className="display max-w-[14ch] text-[clamp(2rem,3.6vw,3.3rem)] leading-[1.02]">Repérez l’enseigne rouge, au 129.</p>
                <div>
                  <button type="button" onClick={() => setMap(true)} className="btn btn-dore max-sm:w-full">
                    <MapPin size={19} aria-hidden="true" /> Afficher la carte Google
                  </button>
                  <p className="mt-3 text-[0.9rem] text-creme/80">La carte est chargée depuis Google, qui peut déposer des cookies.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
