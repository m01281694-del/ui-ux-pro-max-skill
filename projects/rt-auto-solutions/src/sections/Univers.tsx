import Image from 'next/image'
import { Icone, d } from '@/components/ui/commun'

export function Univers() {
  return (
    <section className="split" id="engagements" aria-labelledby="split-title">
    <div className="split__media">
      <Image src="/img/hero-car-2.webp" alt="Voiture de sport photographiée dans un atelier sombre, phares allumés" width={2000} height={1333} sizes="(max-width: 900px) 100vw, 60vw" />
      <div className="split__caption"><span>RT</span> Auto Solutions</div>
    </div>
    <div className="split__body">
      <p className="eyebrow" data-reveal><span className="eyebrow__bar"></span>L’univers RT AUTO SOLUTIONS</p>
      <h2 className="h2" id="split-title" data-reveal>De la pièce au véhicule, <em>nous avons la solution.</em></h2>
      <ul className="commit">
        <li className="commit__item" data-reveal><span className="commit__icon"><Icone nom="tag" /></span><div><h3>Prix compétitifs</h3><p>Des solutions pensées pour répondre à votre budget.</p></div></li>
        <li className="commit__item" data-reveal style={d('.08s')}><span className="commit__icon"><Icone nom="speed" /></span><div><h3>Rapidité</h3><p>Une prise en charge efficace de vos demandes.</p></div></li>
        <li className="commit__item" data-reveal style={d('.16s')}><span className="commit__icon"><Icone nom="shield" /></span><div><h3>Qualité et garantie</h3><p>Une attention particulière portée à la qualité des produits proposés.</p></div></li>
        <li className="commit__item" data-reveal style={d('.24s')}><span className="commit__icon"><Icone nom="chat" /></span><div><h3>Accompagnement</h3><p>Des renseignements et des conseils pour vous orienter dans vos recherches.</p></div></li>
      </ul>
    </div>
  </section>
  )
}
