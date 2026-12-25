'use client'

import { useRef, useState } from 'react'
import { Icone } from '@/components/ui/commun'

const engagements = [
  ['Vous écouter et comprendre précisément votre besoin avant de vous proposer une solution.', 'Écoute'],
  ['Vous orienter vers la bonne pièce, neuve ou d’occasion, adaptée à votre véhicule.', 'Conseil'],
  ['Vous proposer des prix justes et des informations claires, sans mauvaise surprise.', 'Transparence'],
  ['Vous accueillir directement en magasin, sans rendez-vous, pour finaliser votre achat.', 'Proximité'],
]

export function Engagements() {
  const ref = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const pas = () => (ref.current!.children[1] as HTMLElement).offsetLeft - (ref.current!.children[0] as HTMLElement).offsetLeft
  const va = (sens: number) => ref.current!.scrollBy({ left: sens * pas(), behavior: 'smooth' })
  return (
    <section className="section section--dark pledges" aria-labelledby="pledges-title">
      <div className="container">
        <div className="section-head section-head--split">
          <div>
            <p className="eyebrow eyebrow--light" data-reveal><span className="eyebrow__bar" />Au quotidien</p>
            <h2 className="h2" id="pledges-title" data-reveal>Nos engagements <em>au quotidien</em></h2>
          </div>
          <div className="carousel__nav" data-reveal>
            <button className="icon-btn icon-btn--line" type="button" aria-label="Engagement précédent" onClick={() => va(-1)}><Icone nom="arrow-left" /></button>
            <button className="icon-btn icon-btn--line" type="button" aria-label="Engagement suivant" onClick={() => va(1)}><Icone nom="arrow-right" /></button>
          </div>
        </div>
        <div ref={ref} className="carousel" tabIndex={0} role="region" aria-label="Nos engagements" onScroll={() => setI(Math.min(engagements.length - 1, Math.round(ref.current!.scrollLeft / pas())))}>
          {engagements.map(([texte, mot], n) => (
            <article className="pledge" key={mot}>
              <span className="pledge__num">0{n + 1}</span>
              <p className="pledge__quote">{texte}</p>
              <p className="pledge__tag">{mot}</p>
            </article>
          ))}
        </div>
        <div className="carousel__dots" aria-hidden="true">{engagements.map(([, mot], n) => <span key={mot} className={n === i ? 'is-active' : ''} />)}</div>
      </div>
    </section>
  )
}
