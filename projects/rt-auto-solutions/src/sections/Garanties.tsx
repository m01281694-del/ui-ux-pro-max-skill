import { Garantie, Icone, d } from '@/components/ui/commun'

export function Garanties() {
  return (
    <section className="section section--dark warranty" id="garanties" aria-labelledby="warranty-title">
    <div className="container">
      <div className="section-head section-head--split">
        <div>
          <p className="eyebrow eyebrow--light" data-reveal><span className="eyebrow__bar"></span>Achetez en confiance</p>
          <h2 className="h2" id="warranty-title" data-reveal>Nos <em>garanties</em></h2>
        </div>
        <p className="section-head__aside" data-reveal>Pièces neuves, pièces d’occasion ou véhicule : chaque achat chez RT AUTO SOLUTIONS est garanti. Les conditions vous sont détaillées au moment de l’achat.</p>
      </div>
      <ul className="warranty__grid">
        <li className="wcard" data-reveal>
          <span className="wcard__icon"><Icone nom="shield" /></span>
          <h3>Pièces neuves</h3>
          <p className="wcard__label">Durée de garantie</p>
          <p className="wcard__value"><Garantie cle="newParts" /></p>
          <p className="wcard__note">Pièces neuves toutes marques, garanties.</p>
        </li>
        <li className="wcard" data-reveal style={d('.08s')}>
          <span className="wcard__icon"><Icone nom="wrench" /></span>
          <h3>Pièces d’occasion</h3>
          <p className="wcard__label">Durée de garantie</p>
          <p className="wcard__value"><Garantie cle="usedParts" /></p>
          <p className="wcard__note">Pièces de seconde main garanties — aucune pièce reconditionnée.</p>
        </li>
        <li className="wcard" data-reveal style={d('.16s')}>
          <span className="wcard__icon"><Icone nom="car" /></span>
          <h3>Véhicules d’occasion</h3>
          <p className="wcard__label">Durée de garantie</p>
          <p className="wcard__value"><Garantie cle="vehicles" /></p>
          <p className="wcard__note">Véhicules d’occasion de toutes catégories, garantis.</p>
        </li>
      </ul>
      <p className="warranty__legal" data-reveal><Icone nom="info" /><span>En complément de la garantie commerciale, les produits vendus par un professionnel à un particulier bénéficient des garanties légales : <strong>garantie légale de conformité</strong> et <strong>garantie des vices cachés</strong>.</span></p>
    </div>
  </section>
  )
}
