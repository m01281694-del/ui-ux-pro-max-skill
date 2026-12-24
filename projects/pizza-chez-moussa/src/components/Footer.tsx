import { business, nav } from '../data/business'
import { photoCredits } from '../data/gallery'
import { onAnchor } from './Header'

export function Footer() {
  const { legal } = business
  return (
    <footer className="bg-charbon">
      <div className="wrap pt-20 pb-28 lg:pt-28 lg:pb-10">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <p className="display max-w-[14ch] text-[clamp(2.4rem,5vw,4.6rem)]">À tout de suite, chez Moussa.</p>
          <div className="grid grid-cols-2 gap-x-12 gap-y-8 sm:gap-x-20">
            <nav aria-label="Pied de page">
              <ul>
                {nav.map((n) => (
                  <li key={n.id}>
                    <a href={`#${n.id}`} onClick={onAnchor(n.id)} className="inline-flex min-h-11 items-center hover:text-dore">
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <ul aria-label="Réseaux sociaux">
              {business.socials.map((x) => (
                <li key={x.label}>
                  <a href={x.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-dore">
                    {x.label}
                    <span className="sr-only"> (nouvel onglet)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-14 border-t border-creme/15 pt-6 text-[0.95rem] text-creme/75">
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center hover:text-dore">Mentions légales et crédits</summary>
            <div className="max-w-[75ch] space-y-2 pt-2 pb-4">
              <p>
                {legal.company}, {business.street}, {business.postalCode} {business.city}. {legal.registration}. TVA {legal.vat}. Contact :{' '}
                <a className="underline underline-offset-4 hover:text-dore" href={`mailto:${legal.email}`}>
                  {legal.email}
                </a>
                , {business.phoneDisplay}.
              </p>
              <p>Hébergement : {legal.host}.</p>
              <p>Ce site ne dépose aucun cookie. Seule la carte Google, chargée à votre demande, peut en déposer.</p>
              <p>{photoCredits}</p>
            </div>
          </details>
          <p className="mt-2">Prix en euros, service sur place et à emporter.</p>
        </div>
      </div>
    </footer>
  )
}
