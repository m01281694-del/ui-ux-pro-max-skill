import Image from 'next/image'
import Link from 'next/link'
import { Info } from '@/components/ui/commun'
import { services, site } from '@/data/site'

export function Pied() {
  return (
    <footer className="footer">
  <div className="container">
    <div className="footer__top">
      <div className="footer__brand">
        <Image src="/img/logo-light.webp" alt="RT AUTO SOLUTIONS" width={720} height={313} sizes="200px" />
        <p>Depuis 2005, RT AUTO SOLUTIONS accompagne les particuliers dans leurs recherches de pièces automobiles et de véhicules d’occasion.</p>
        <p className="footer__slogan">« De la pièce au véhicule, nous avons la solution. »</p>
      </div>
      <div className="footer__col">
        <h3>Navigation</h3>
        <ul>
          <li><Link href="/#accueil">Accueil</Link></li>
          <li><Link href="/#pieces">Pièces automobiles</Link></li>
          <li><Link href="/vehicules">Véhicules d’occasion</Link></li>
          <li><Link href="/#entreprise">Notre entreprise</Link></li>
          <li><Link href="/#contact">Contact</Link></li>
        </ul>
      </div>
      <div className="footer__col">
        <h3>Services</h3>
        <ul>
          <li><button type="button" className="link-btn" data-open="part-modal" data-condition="Neuve">Pièces neuves</button></li>
          <li><button type="button" className="link-btn" data-open="part-modal" data-condition="Occasion">Pièces d’occasion</button></li>
          <li><Link href="/vehicules">Vente de véhicules</Link></li>
          {services.estimation.actif && <li><Link href="/estimation">{services.estimation.nom}</Link></li>}
          <li><button type="button" className="link-btn" data-open="quote-modal">Demande de devis</button></li>
          <li><button type="button" className="link-btn" data-open="reservation-modal">Demande de réservation</button></li>
          <li><Link href="/#livraison">Envoi par colis &amp; paiement en ligne</Link></li>
          <li><Link href="/#garanties">Garantie pièces &amp; véhicules</Link></li>
        </ul>
      </div>
      <div className="footer__col">
        <h3>Contact</h3>
        <ul className="footer__coords">
          <li><span>Téléphone</span><strong><Info cle="phone" /></strong></li>
          <li><span>Email</span><strong><Info cle="email" /></strong></li>
          <li><span>Adresse</span><strong><Info cle="address" /></strong></li>
          <li><span>Horaires</span><strong><Info cle="hours" /></strong></li>
          {site.reseaux.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.nom}</a></li>)}
        </ul>
      </div>
    </div>
    <div className="footer__bottom">
      <p>© {new Date().getFullYear()} {site.nom}, SIRET {site.siret}. Tous droits réservés.</p>
      <ul>
        <li><Link href="/informations-legales#mentions">Mentions légales</Link></li>
        <li><Link href="/informations-legales#confidentialite">Politique de confidentialité</Link></li>
        <li><Link href="/informations-legales#cookies">Gestion des cookies</Link></li>
      </ul>
    </div>
  </div>
  </footer>
  )
}
