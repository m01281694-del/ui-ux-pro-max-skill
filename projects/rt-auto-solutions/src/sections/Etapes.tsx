import { d } from '@/components/ui/commun'

export function Etapes() {
  return (
    <section className="section section--dark steps" id="fonctionnement" aria-labelledby="steps-title">
    <div className="container">
      <div className="section-head section-head--center">
        <p className="eyebrow eyebrow--light" data-reveal><span className="eyebrow__bar"></span>Comment ça marche</p>
        <h2 className="h2" id="steps-title" data-reveal>Votre demande, <em>notre priorité.</em></h2>
      </div>
      <div className="timeline-wrap">
      <ol className="timeline">
        <li className="timeline__step" data-reveal><span className="timeline__num">01</span><span className="timeline__dot" aria-hidden="true"></span><h3>Vous recherchez</h3><p>Vous avez besoin d’une pièce ou recherchez un véhicule.</p></li>
        <li className="timeline__step" data-reveal style={d('.1s')}><span className="timeline__num">02</span><span className="timeline__dot" aria-hidden="true"></span><h3>Vous nous contactez</h3><p>Transmettez-nous votre demande avec les informations utiles.</p></li>
        <li className="timeline__step" data-reveal style={d('.2s')}><span className="timeline__num">03</span><span className="timeline__dot" aria-hidden="true"></span><h3>Nous vous renseignons</h3><p>Nous étudions votre besoin et vous apportons une réponse adaptée.</p></li>
        <li className="timeline__step" data-reveal style={d('.3s')}><span className="timeline__num">04</span><span className="timeline__dot" aria-hidden="true"></span><h3>Vous passez à l’achat</h3><p>Vous pouvez venir directement au magasin, sans rendez-vous, pour effectuer votre achat.</p></li>
      </ol>
      <div className="timeline__line" aria-hidden="true"><span></span></div>
      </div>
    </div>
  </section>
  )
}
