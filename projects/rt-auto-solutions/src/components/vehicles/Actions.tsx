'use client'

import { ouvre } from '@/components/forms/Fenetres'
import { Icone } from '@/components/ui/commun'
import { site } from '@/data/site'
import { nomVehicule, type Vehicule } from '@/data/vehicules'

export function Actions({ v }: { v: Vehicule }) {
  const nom = `${nomVehicule(v)} (${v.annee})${v.exemple ? ', exemple de présentation' : ''}`
  return (
    <div className="grid gap-3">
      <button type="button" className="btn btn--red btn--block" onClick={() => ouvre('devis', { type: 'Véhicule d’occasion', marque: v.marque, modele: v.modele, annee: String(v.annee), message: `Je souhaite des informations sur : ${nom}.` })}>Demander des informations</button>
      <button type="button" className="btn btn--ghost btn--block" onClick={() => ouvre('essai', { produit: nom })}><Icone nom="calendar" /> Demander un essai</button>
      {site.telephone && <a className="btn btn--ghost btn--block" href={`tel:${site.telephone.replace(/\s/g, '')}`}><Icone nom="phone" /> {site.telephone}</a>}
    </div>
  )
}
