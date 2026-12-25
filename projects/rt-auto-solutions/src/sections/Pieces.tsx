'use client'

import Image from 'next/image'
import { useState } from 'react'
import { ouvre } from '@/components/forms/Fenetres'
import { d, Icone, Titre } from '@/components/ui/commun'
import { pieces } from '@/data/pieces'

export function Pieces() {
  const [filtre, setFiltre] = useState('')
  const liste = pieces.filter((p) => !filtre || p.id === filtre)
  return (
    <section className="section section--dark parts" id="pieces" aria-labelledby="parts-title">
      <div className="container">
        <div className="section-head section-head--split">
          <Titre surtitre="Notre spécialité" id="parts-title" clair>Toutes vos pièces <em>automobiles</em></Titre>
          <div className="section-head__aside" data-reveal>
            <p>Découvrez notre sélection de pièces automobiles neuves et d’occasion, toutes marques.</p>
            <button className="btn btn--red" type="button" data-open="piece"><Icone nom="search" /> Rechercher une pièce</button>
          </div>
        </div>
        <div className="chips" role="group" aria-label="Filtrer par catégorie">
          {[{ id: '', court: 'Toutes les pièces' }, ...pieces].map((p) => (
            <button key={p.id} type="button" className={`chip ${filtre === p.id ? 'is-active' : ''}`} aria-pressed={filtre === p.id} onClick={() => setFiltre(p.id)}>{p.court}</button>
          ))}
        </div>
        <div className="parts__grid" aria-live="polite">
          {liste.map((p, i) => (
            <button key={p.id} type="button" className="part-card is-entering" style={d(`${i * 0.06}s`)} onClick={() => ouvre('piece', { piece: p.nom })}>
              <span className="part-card__img"><Image src={`/img/${p.image}.webp`} alt={p.alt} width={600} height={400} sizes="(max-width: 600px) 100vw, (max-width: 1100px) 50vw, 330px" /></span>
              <span className="part-card__body">
                <span className="part-card__icon"><Icone nom={p.icone} /></span>
                <h3>{p.nom}</h3>
                <p>{p.texte}</p>
                <span className="part-card__foot"><span>Demander cette pièce</span><span className="part-card__arrow"><Icone nom="arrow-right" /></span></span>
              </span>
            </button>
          ))}
          <button type="button" className="part-card part-card--cta is-entering" style={d(`${liste.length * 0.06}s`)} data-open="piece">
            <span className="part-card__big" aria-hidden="true">?</span>
            <span className="part-card__body">
              <h3>Vous ne trouvez pas votre pièce ?</h3>
              <p>Décrivez-nous la pièce recherchée : marque, modèle, année, motorisation.</p>
              <span className="part-card__foot"><span>Rechercher une pièce</span><span className="part-card__arrow"><Icone nom="arrow-right" /></span></span>
            </span>
          </button>
        </div>
        <p className="parts__note">Disponibilité selon les références : contactez-nous pour vérifier. Photos d’illustration.</p>
      </div>
    </section>
  )
}
