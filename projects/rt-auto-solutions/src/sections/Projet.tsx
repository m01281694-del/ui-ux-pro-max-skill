import Image from 'next/image'
import Link from 'next/link'

export function Projet() {
  return (
    <section className="pano" aria-labelledby="pano-title">
    <div className="pano__media" aria-hidden="true">
      <Image src="/img/used-vehicles.webp" alt="" width={2000} height={1333} sizes="100vw" />
    </div>
    <div className="container pano__inner">
      <p className="eyebrow eyebrow--light" data-reveal><span className="eyebrow__bar"></span>Besoin d’une pièce automobile ?</p>
      <h2 className="pano__title" id="pano-title" data-reveal>Parlons de votre <em>projet automobile.</em></h2>
      <p className="pano__text" data-reveal>Une pièce spécifique à trouver ? Un renseignement ? Une recherche de véhicule ? RT AUTO SOLUTIONS vous accompagne.</p>
      <div className="pano__ctas" data-reveal>
        <button className="btn btn--red btn--lg" type="button" data-open="quote-modal">Demander un devis <span className="btn__arrow" aria-hidden="true">→</span></button>
        <Link className="btn btn--ghost btn--lg" href="/#contact">Nous contacter</Link>
      </div>
    </div>
  </section>
  )
}
