import Image from 'next/image'
import { d } from '@/components/ui/commun'

export function Entreprise() {
  return (
    <section className="section section--light about" id="entreprise" aria-labelledby="about-title">
    <div className="container about__grid">
      <div className="about__media" data-reveal="left">
        <div className="about__img">
          <Image src="/img/automotive-detail.webp" alt="Professionnel de l'automobile intervenant sur un compartiment moteur" width={1400} height={933} sizes="(max-width: 900px) 100vw, 60vw" />
        </div>
        <div className="about__badge" aria-hidden="true"><small>Depuis</small><strong>2005</strong></div>
        <p className="img-credit">Photo d’illustration</p>
      </div>
      <div className="about__body">
        <p className="eyebrow" data-reveal><span className="eyebrow__bar"></span>Notre histoire</p>
        <h2 className="h2" id="about-title" data-reveal>Une expertise automobile <em>depuis 2005</em></h2>
        <p className="lead" data-reveal>Depuis 2005, RT AUTO SOLUTIONS accompagne les particuliers dans leurs besoins automobiles. Spécialisée dans la vente de pièces automobiles neuves et d’occasion ainsi que de véhicules d’occasion, l’entreprise met son expérience au service de ses clients.</p>
        <p data-reveal>Notre priorité : vous proposer des solutions adaptées, avec des prix compétitifs, de la rapidité, de la qualité et un véritable accompagnement.</p>
        <dl className="stats">
          <div className="stat" data-reveal><dt className="stat__label">Année de création</dt><dd className="stat__value">2005</dd></div>
          <div className="stat" data-reveal style={d('.08s')}><dt className="stat__label">Marques automobiles</dt><dd className="stat__value">Toutes</dd></div>
          <div className="stat" data-reveal style={d('.16s')}><dt className="stat__label">Pièces disponibles</dt><dd className="stat__value stat__value--sm">Neuves &amp; occasion</dd></div>
          <div className="stat" data-reveal style={d('.24s')}><dt className="stat__label">Accueil en magasin</dt><dd className="stat__value">Sans RDV</dd></div>
        </dl>
      </div>
    </div>
  </section>
  )
}
