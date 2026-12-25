import Link from 'next/link'
import { Phone } from 'lucide-react'
import { SITE } from '@/data/site'

export default function NotFound() {
  return (
    <main id="contenu" className="grain relative grid min-h-[100svh] place-items-center overflow-hidden bg-night px-5 text-center">
      <span aria-hidden="true" className="font-display text-outline pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-[clamp(10rem,40vw,34rem)] leading-none opacity-40">
        404
      </span>
      <div className="relative max-w-xl">
        <p className="eyebrow text-mozza">Page introuvable</p>
        <h1 className="font-display mt-4 text-[clamp(2.6rem,7vw,5rem)] leading-[0.92]">
          Cette page s’est <em className="text-mozza">envolée.</em>
        </h1>
        <p className="mt-5 text-muted">Elle n’existe pas ou a été déplacée. Votre pizza, elle, vous attend toujours.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">
            Retour à l’accueil
          </Link>
          <Link href="/#carte" className="btn btn-ghost">
            Voir la carte
          </Link>
          <a href={`tel:${SITE.phones[0].tel}`} className="btn btn-ghost">
            <Phone className="size-4" aria-hidden="true" /> {SITE.phones[0].display}
          </a>
        </div>
      </div>
    </main>
  )
}
