import { Icone, d } from '@/components/ui/commun'

export function Avantages() {
  return (
    <section className="section section--light benefits" id="avantages" aria-labelledby="benefits-title">
    <div className="container">
      <div className="section-head section-head--split">
        <div>
          <p className="eyebrow" data-reveal><span className="eyebrow__bar"></span>Vos avantages</p>
          <h2 className="h2" id="benefits-title" data-reveal>Pourquoi choisir <em>RT AUTO SOLUTIONS ?</em></h2>
        </div>
        <p className="section-head__aside" data-reveal>Quatre exigences qui guident chaque conseil, chaque pièce et chaque véhicule proposé.</p>
      </div>
      <ul className="benefits__grid">
        <li className="benefit" data-reveal><span className="benefit__num">01</span><Icone nom="tag" className="benefit__icon" /><h3>Prix</h3><p>Des tarifs compétitifs sur les pièces neuves comme d’occasion, ainsi que sur les véhicules.</p></li>
        <li className="benefit" data-reveal style={d('.08s')}><span className="benefit__num">02</span><Icone nom="speed" className="benefit__icon" /><h3>Rapidité</h3><p>Une réponse rapide à vos demandes de pièces, de renseignements et de devis.</p></li>
        <li className="benefit" data-reveal style={d('.16s')}><span className="benefit__num">03</span><Icone nom="check" className="benefit__icon" /><h3>Qualité</h3><p>Des pièces neuves ou d’occasion sélectionnées avec attention — aucune pièce reconditionnée.</p></li>
        <li className="benefit" data-reveal style={d('.24s')}><span className="benefit__num">04</span><Icone nom="shield" className="benefit__icon" /><h3>Garantie &amp; accompagnement</h3><p>Des produits garantis — conditions précisées lors de l’achat — et des conseils pour faire le bon choix.</p></li>
      </ul>
    </div>
  </section>
  )
}
