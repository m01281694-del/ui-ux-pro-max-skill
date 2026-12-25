'use client'

import { useState } from 'react'
import { Titre } from '@/components/ui/commun'
import { faq } from '@/data/faq'

export function Questions() {
  const [ouverte, setOuverte] = useState(-1)
  return (
    <section className="section section--light faq" id="faq" aria-labelledby="faq-title">
      <div className="container faq__grid">
        <div className="faq__head">
          <Titre surtitre="Questions fréquentes" id="faq-title">Vos questions, <em>nos réponses</em></Titre>
          <p data-reveal>Vous ne trouvez pas votre réponse ? Contactez-nous ou passez directement au magasin.</p>
          <button className="btn btn--dark" type="button" data-open="contact">Poser une question <span className="btn__arrow" aria-hidden="true">→</span></button>
        </div>
        <div className="accordion" data-reveal>
          {faq.map(([q, r], i) => (
            <div key={q} className={`acc ${ouverte === i ? 'is-open' : ''}`}>
              <h3><button type="button" className="acc__btn" aria-expanded={ouverte === i} aria-controls={`r${i}`} onClick={() => setOuverte(ouverte === i ? -1 : i)}>{q}<span className="acc__icon" aria-hidden="true" /></button></h3>
              <div className="acc__panel" id={`r${i}`} inert={ouverte !== i}><div><p>{r}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
