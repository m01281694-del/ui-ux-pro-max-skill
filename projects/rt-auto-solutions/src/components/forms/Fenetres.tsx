'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Icone, type NomIcone } from '@/components/ui/commun'
import { faq } from '@/data/faq'
import { pieces } from '@/data/pieces'
import { euros, kms, nomVehicule, vehicules } from '@/data/vehicules'
import { formulaires, type TypeDemande } from '@/lib/demandes'
import { allerA, fige } from '@/lib/defilement'
import { Formulaire } from './Formulaire'

type Ouverte = { type: TypeDemande | 'recherche'; valeurs: Record<string, string>; n: number }

/** Anciens identifiants de la maquette, conservés dans les sections converties. */
const alias: Record<string, Ouverte['type']> = { 'quote-modal': 'devis', 'part-modal': 'piece', 'reservation-modal': 'reservation', 'search-modal': 'recherche' }

export const ouvre = (type: Ouverte['type'], valeurs: Record<string, string> = {}) => dispatchEvent(new CustomEvent('rt:fenetre', { detail: { type, valeurs } }))

/** Une seule fenêtre pour tout le site. Tout élément `data-open` l'ouvre. */
export function Fenetres() {
  const ref = useRef<HTMLDialogElement>(null)
  const [o, setO] = useState<Ouverte | null>(null)

  useEffect(() => {
    let n = 0
    const montre = (type: Ouverte['type'], valeurs: Record<string, string>) => {
      setO({ type, valeurs, n: ++n })
      if (!ref.current!.open) { ref.current!.showModal(); fige(true) }
      ref.current!.scrollTop = 0
    }
    const clic = (e: MouseEvent) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-open]')
      if (!b) return
      const { open, type, condition } = b.dataset
      montre(alias[open!] ?? (open as TypeDemande), { ...(type === 'colis' && { type: 'Envoi par colis' }), ...(condition && { etat: condition }) })
    }
    const perso = (e: Event) => { const x = (e as CustomEvent).detail; montre(x.type, x.valeurs) }
    document.addEventListener('click', clic)
    addEventListener('rt:fenetre', perso)
    return () => { document.removeEventListener('click', clic); removeEventListener('rt:fenetre', perso) }
  }, [])

  const F = o && o.type !== 'recherche' ? formulaires[o.type] : null
  return (
    <dialog ref={ref} className={`fenetre ${o?.type === 'recherche' ? 'fenetre--recherche' : ''}`} aria-labelledby="fenetre-titre" data-lenis-prevent onClose={() => { fige(false); setO(null) }} onClick={(e) => { if (e.target === ref.current) ref.current?.close() }}>
      {o && (
        <div className="fenetre__corps">
          <button className="icon-btn modal__close" type="button" aria-label="Fermer" onClick={() => ref.current?.close()}><Icone nom="close" /></button>
          {F ? (
            <>
              <div className="modal__head">
                <p className="eyebrow"><span className="eyebrow__bar" />{F.surtitre}</p>
                <h2 id="fenetre-titre">{F.titre}</h2>
                <p>{F.intro}</p>
              </div>
              <Formulaire key={o.n} type={o.type as TypeDemande} valeurs={o.valeurs} />
            </>
          ) : <Recherche ferme={() => ref.current?.close()} />}
        </div>
      )}
    </dialog>
  )
}

const plat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function Recherche({ ferme }: { ferme: () => void }) {
  const routeur = useRouter()
  const [q, setQ] = useState('')
  const entrees: { genre: string; titre: string; texte: string; icone: NomIcone; va: () => void }[] = [
    ...pieces.map((p) => ({ genre: 'Pièces', titre: p.nom, texte: p.texte, icone: p.icone, va: () => ouvre('piece', { piece: p.nom }) })),
    ...vehicules.map((v) => ({ genre: v.exemple ? 'Véhicule, exemple' : 'Véhicule', titre: nomVehicule(v), texte: `${v.type}, ${v.annee}, ${kms(v.km)}, ${euros(v.prix)}`, icone: 'car' as const, va: () => { ferme(); routeur.push(`/vehicules/${v.slug}`) } })),
    ...faq.map(([titre, texte]) => ({ genre: 'Question', titre, texte, icone: 'info' as const, va: () => { ferme(); const f = document.getElementById('faq'); if (f) allerA(f); else routeur.push('/#faq') } })),
  ]
  const mots = plat(q).split(/\s+/).filter(Boolean)
  const res = mots.length ? entrees.filter((e) => mots.every((m) => plat(`${e.titre} ${e.texte} ${e.genre}`).includes(m))).slice(0, 8) : []
  return (
    <div className="search">
      <h2 className="search__title" id="fenetre-titre">Que recherchez-vous ?</h2>
      <div className="search__field">
        <Icone nom="search" />
        <label className="sr-only" htmlFor="recherche">Rechercher</label>
        <input id="recherche" type="search" autoFocus placeholder="Pièce, marque, véhicule, question…" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!mots.length && <div className="search__suggest"><p>Suggestions</p><div className="search__tags">{['Moteur', 'Carrosserie', 'Occasion', 'SUV', 'Colis'].map((s) => <button key={s} type="button" className="chip chip--dark" onClick={() => setQ(s)}>{s}</button>)}</div></div>}
      <ul className="search__results" aria-live="polite">
        {res.map((e) => <li key={e.genre + e.titre}><button type="button" onClick={e.va}><span className="r-icon"><Icone nom={e.icone} /></span><span className="r-text"><strong>{e.titre}</strong><span>{e.texte}</span></span><span className="r-kind">{e.genre}</span></button></li>)}
        {mots.length > 0 && !res.length && <li className="search__empty">Aucun résultat pour « {q} ». <button type="button" className="link-btn" onClick={() => ouvre('piece', { piece: q })}>Décrivez-nous votre besoin</button></li>}
      </ul>
    </div>
  )
}
