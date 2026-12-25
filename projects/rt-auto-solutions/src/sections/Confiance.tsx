import { Icone, d } from '@/components/ui/commun'

export function Confiance() {
  return (
    <section className="trust" aria-label="Nos points forts">
    <div className="container">
      <ul className="trust__list">
        <li className="trust__item" data-reveal><Icone nom="calendar" /><div><strong>Depuis 2005</strong><span>Une expérience reconnue</span></div></li>
        <li className="trust__item" data-reveal style={d('.08s')}><Icone nom="car" /><div><strong>Toutes marques</strong><span>Pièces &amp; véhicules</span></div></li>
        <li className="trust__item" data-reveal style={d('.16s')}><Icone nom="shield" /><div><strong>Qualité &amp; garantie</strong><span>Neuf et occasion</span></div></li>
        <li className="trust__item" data-reveal style={d('.24s')}><Icone nom="store" /><div><strong>Magasin physique</strong><span>Sans rendez-vous</span></div></li>
        <li className="trust__item" data-reveal style={d('.32s')}><Icone nom="box" /><div><strong>Envoi par colis</strong><span>À l’adresse de votre choix</span></div></li>
      </ul>
    </div>
  </section>
  )
}
