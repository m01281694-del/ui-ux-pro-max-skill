import { Icone, d } from '@/components/ui/commun'

export function Colis() {
  return (
    <section className="section section--light remote" id="livraison" aria-labelledby="remote-title">
    <div className="container">
      <div className="remote__card">
        <div className="remote__intro">
          <p className="eyebrow" data-reveal><span className="eyebrow__bar"></span>Commande à distance</p>
          <h2 className="h2" id="remote-title" data-reveal>Payez en ligne, <em>recevez par colis.</em></h2>
          <p className="lead" data-reveal>Vous ne pouvez pas vous déplacer ? RT AUTO SOLUTIONS vous propose de régler votre pièce en ligne et de la recevoir directement par colis.</p>
          <p className="remote__soon" data-reveal><span className="badge badge--soon">Bientôt disponible</span> Le paiement en ligne sécurisé sera activé dans la version définitive du site.</p>
          <div className="remote__ctas" data-reveal>
            <button className="btn btn--red" type="button" data-open="quote-modal" data-type="colis">Demander un envoi par colis <span className="btn__arrow" aria-hidden="true">→</span></button>
          </div>
        </div>
        <ol className="remote__steps">
          <li data-reveal><span className="remote__icon"><Icone nom="search" /></span><div><strong>01 — Votre demande</strong><p>Indiquez la pièce recherchée et votre véhicule. Nous confirmons la disponibilité et le prix.</p></div></li>
          <li data-reveal style={d('.1s')}><span className="remote__icon"><Icone nom="card" /></span><div><strong>02 — Paiement en ligne</strong><p>Réglez votre commande directement sur le site, par paiement en ligne sécurisé.</p></div></li>
          <li data-reveal style={d('.2s')}><span className="remote__icon"><Icone nom="box" /></span><div><strong>03 — Envoi par colis</strong><p>Votre pièce est emballée avec soin et expédiée par colis à l’adresse de votre choix.</p></div></li>
        </ol>
      </div>
    </div>
  </section>
  )
}
