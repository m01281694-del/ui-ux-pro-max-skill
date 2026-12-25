'use client'

import { AnimatePresence, m } from 'motion/react'
import { useState } from 'react'
import { ouvre } from '@/components/forms/Fenetres'
import { Icone } from '@/components/ui/commun'
import { nomVehicule, vehicules, type Vehicule } from '@/data/vehicules'
import { Carte } from './Carte'

const uniques = <T,>(f: (v: Vehicule) => T) => [...new Set(vehicules.map(f))].sort()
const prix = [10000, 15000, 20000, 25000, 30000, 40000].filter((p) => vehicules.some((v) => v.prix <= p))
const vide = { q: '', marque: '', budget: '', annee: '', energie: '', type: '', tri: 'recent' }
const tris: Record<string, (a: Vehicule, b: Vehicule) => number> = {
  recent: (a, b) => b.annee - a.annee, prix: (a, b) => a.prix - b.prix, 'prix-desc': (a, b) => b.prix - a.prix, km: (a, b) => a.km - b.km,
}
const plat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function Catalogue() {
  const [f, setF] = useState(vide)
  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [e.target.name]: e.target.value })
  const liste = vehicules
    .filter((v) => (!f.marque || v.marque === f.marque) && (!f.budget || v.prix <= +f.budget) && (!f.annee || v.annee >= +f.annee) && (!f.energie || v.energie === f.energie) && (!f.type || v.type === f.type)
      && plat(f.q).split(/\s+/).every((mot) => plat(`${nomVehicule(v)} ${v.type} ${v.energie} ${v.boite} ${v.annee} ${v.couleur}`).includes(mot)))
    .sort(tris[f.tri])
  const choix = (nom: keyof typeof vide, label: string, tous: string, options: (string | number)[], texte = String as (x: string | number) => string) => (
    <div className="filters__field">
      <label htmlFor={`f-${nom}`}>{label}</label>
      <select id={`f-${nom}`} name={nom} value={f[nom]} onChange={change}><option value="">{tous}</option>{options.map((o) => <option key={o} value={o}>{texte(o)}</option>)}</select>
    </div>
  )
  return (
    <>
      <form className="filters filters--large" aria-label="Filtrer les véhicules" onSubmit={(e) => e.preventDefault()}>
        <div className="filters__field filters__recherche">
          <label htmlFor="f-q">Recherche</label>
          <input id="f-q" name="q" type="search" placeholder="Modèle, couleur, boîte…" value={f.q} onChange={change} />
        </div>
        {choix('marque', 'Marque', 'Toutes', uniques((v) => v.marque))}
        {choix('budget', 'Budget max.', 'Indifférent', prix, (p) => `${(+p).toLocaleString('fr-FR')} €`)}
        {choix('annee', 'Année min.', 'Indifférente', uniques((v) => v.annee))}
        {choix('energie', 'Énergie', 'Toutes', uniques((v) => v.energie))}
        {choix('type', 'Type', 'Tous', uniques((v) => v.type))}
        <div className="filters__field">
          <label htmlFor="f-tri">Trier par</label>
          <select id="f-tri" name="tri" value={f.tri} onChange={change}><option value="recent">Plus récent</option><option value="prix">Prix croissant</option><option value="prix-desc">Prix décroissant</option><option value="km">Kilométrage</option></select>
        </div>
        <button className="btn btn--line btn--sm filters__reset" type="button" onClick={() => setF(vide)}>Réinitialiser</button>
      </form>
      <p className="filters__count" aria-live="polite"><strong>{liste.length}</strong> véhicule{liste.length > 1 ? 's' : ''} sur {vehicules.length}</p>
      <div className="vehicles__grid vehicles__grid--3">
        <AnimatePresence mode="popLayout">
          {liste.map((v) => (
            <m.div key={v.slug} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}><Carte v={v} /></m.div>
          ))}
        </AnimatePresence>
      </div>
      {!liste.length && (
        <div className="vehicles__empty">
          <p><strong>Aucun véhicule ne correspond à ces critères.</strong></p>
          <p>Vous recherchez un modèle précis ? Décrivez-nous votre projet.</p>
          <button className="btn btn--red btn--sm" type="button" onClick={() => ouvre('devis', { type: 'Véhicule d’occasion', marque: f.marque, message: f.q && `Je recherche : ${f.q}` })}><Icone nom="search" /> Décrire ma recherche</button>
        </div>
      )}
    </>
  )
}
