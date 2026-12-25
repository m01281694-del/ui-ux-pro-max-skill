import Link from 'next/link'
import { Marquee } from '@/components/animations/Marquee'
import { InstagramGlyph, Wordmark } from '@/components/ui/Icons'
import { SITE } from '@/data/site'
import { SPRITE_CREDITS, STORY_PHOTOS } from '@/data/media'
import { NAV } from '@/data/nav'

export function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="relative overflow-hidden border-t border-line bg-night pt-20">
      <div aria-hidden="true">
        <Marquee className="opacity-90">
          <span className="font-display whitespace-nowrap px-6 text-[clamp(5rem,16vw,15rem)] leading-none tracking-[-0.03em]">
            {SITE.slogan.replace('.', '')} <span className="text-tomato">·</span>
          </span>
        </Marquee>
      </div>
      <div className="mx-auto mt-16 grid max-w-[1600px] gap-12 px-5 pb-10 sm:px-8 lg:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-5 max-w-sm text-muted">{SITE.tagline}</p>
          <p className="mt-3 max-w-sm text-sm text-faint">{SITE.about}</p>
          <p className="mt-4 text-sm text-faint">
            {SITE.address.street}, {SITE.address.postalCode} {SITE.address.city}
            <br />
            {SITE.phones.map((p, i) => (
              <span key={p.tel}>
                {i > 0 && ' · '}
                <a href={`tel:${p.tel}`} className="hover:text-cream">
                  {p.display}
                </a>
              </span>
            ))}
          </p>
        </div>
        <nav aria-label="Pied de page">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {NAV.map((n) => (
              <li key={n.id}>
                <a href={`/#${n.id}`} className="inline-flex min-h-9 items-center text-muted hover:text-cream">
                  {n.label}
                </a>
              </li>
            ))}
            <li>
              <Link href="/mentions-legales" className="inline-flex min-h-9 items-center text-muted hover:text-cream">
                Mentions légales
              </Link>
            </li>
            <li>
              <Link href="/confidentialite" className="inline-flex min-h-9 items-center text-muted hover:text-cream">
                Confidentialité
              </Link>
            </li>
            <li>
              <a href={SITE.instagram.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-2 text-muted hover:text-cream">
                <InstagramGlyph className="size-4" /> Instagram
              </a>
            </li>
          </ul>
        </nav>
        <div className="text-xs leading-relaxed text-faint">
          <p className="font-semibold text-muted">Images</p>
          <p className="mt-2">
            Film et certains visuels générés par IA d’après notre Végétarienne : visuels non contractuels. Photos signalées « réelles » : AZZO PIZZERIA.
          </p>
          <p className="mt-2">
            Photos d’illustration (licence Unsplash) : {Object.values(STORY_PHOTOS).map((p) => p.credit?.replace(' / Unsplash', '')).join(', ')}. {SPRITE_CREDITS.join(' · ')}.
          </p>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-6 text-xs text-faint sm:px-8">
        <p>
          © {year} {SITE.name}. Prix en euros TTC.
        </p>
        <p>Commande par téléphone uniquement · aucun paiement en ligne.</p>
      </div>
    </footer>
  )
}
