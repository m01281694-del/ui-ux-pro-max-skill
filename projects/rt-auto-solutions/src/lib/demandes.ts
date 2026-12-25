import { z } from 'zod'

export const TYPES = ['contact', 'devis', 'piece', 'reservation', 'essai', 'rendezvous', 'estimation'] as const
export type TypeDemande = (typeof TYPES)[number]

export type Champ = {
  nom: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'annee' | 'nombre' | 'date' | 'zone' | 'liste' | 'choix' | 'photos'
  requis?: boolean
  options?: string[]
  aide?: string
  auto?: string
  /** Largeur : moitié ou tiers de ligne. */
  part?: 2 | 3
}

const identite: Champ[] = [
  { nom: 'nom', label: 'Nom et prénom', requis: true, auto: 'name' },
  { nom: 'email', label: 'Email', type: 'email', requis: true, auto: 'email', part: 2 },
]
const tel = (requis: boolean): Champ => ({ nom: 'telephone', label: 'Téléphone', type: 'tel', requis, auto: 'tel', part: 2 })
const vehicule = (requis: boolean): Champ[] => [
  { nom: 'marque', label: 'Marque', requis, aide: 'ex. Renault', part: 3 },
  { nom: 'modele', label: 'Modèle', requis, aide: 'ex. Clio', part: 3 },
  { nom: 'annee', label: 'Année', type: 'annee', requis, aide: 'ex. 2016', part: 3 },
]

export const formulaires: Record<TypeDemande, { surtitre: string; titre: string; intro: string; bouton: string; champs: Champ[] }> = {
  contact: {
    surtitre: 'Contact', titre: 'Envoyez-nous un message', bouton: 'Envoyer mon message',
    intro: 'Une question, une pièce, un véhicule ? Nous vous répondrons dans les meilleurs délais.',
    champs: [...identite, tel(false), { nom: 'objet', label: 'Objet', type: 'liste', requis: true, options: ['Pièce automobile', 'Véhicule d’occasion', 'Renseignement', 'Autre demande'] }, { nom: 'message', label: 'Message', type: 'zone', requis: true }],
  },
  devis: {
    surtitre: 'Demande de devis', titre: 'Demander un devis', bouton: 'Envoyer ma demande de devis',
    intro: 'Décrivez votre besoin : nous étudions votre demande et revenons vers vous.',
    champs: [...identite, tel(true), { nom: 'type', label: 'Type de demande', type: 'choix', requis: true, options: ['Pièce automobile', 'Véhicule d’occasion', 'Envoi par colis', 'Autre demande'] }, ...vehicule(false), { nom: 'message', label: 'Description du besoin', type: 'zone', requis: true, aide: 'Pièce recherchée, état souhaité, budget, critères du véhicule…' }],
  },
  piece: {
    surtitre: 'Recherche de pièce', titre: 'Quelle pièce recherchez-vous ?', bouton: 'Envoyer ma demande',
    intro: 'Plus votre description est précise, plus notre réponse sera rapide.',
    champs: [...identite, tel(false), ...vehicule(true).map((c) => (c.nom === 'annee' ? { ...c, requis: false } : c)), { nom: 'motorisation', label: 'Motorisation', aide: 'ex. 1.5 dCi 90 ch' }, { nom: 'piece', label: 'Pièce recherchée', requis: true, aide: 'ex. alternateur, rétroviseur gauche…' }, { nom: 'etat', label: 'État souhaité', type: 'choix', requis: true, options: ['Neuve', 'Occasion', 'Indifférent'] }, { nom: 'message', label: 'Informations complémentaires', type: 'zone', aide: 'Référence, numéro de série, côté, couleur…' }, { nom: 'photos', label: 'Photo de la pièce (facultatif)', type: 'photos' }],
  },
  reservation: {
    surtitre: 'Demande de réservation', titre: 'Réserver un produit ou un véhicule', bouton: 'Envoyer ma demande de réservation',
    intro: 'La réservation n’est effective qu’après confirmation par RT AUTO SOLUTIONS.',
    champs: [...identite, tel(true), { nom: 'produit', label: 'Produit ou véhicule', requis: true }, { nom: 'date', label: 'Date souhaitée', type: 'date' }, { nom: 'message', label: 'Message', type: 'zone' }],
  },
  essai: {
    surtitre: 'Demande d’essai', titre: 'Demander un essai', bouton: 'Envoyer ma demande d’essai',
    intro: 'Proposez une date : RT AUTO SOLUTIONS vous confirme si l’essai est possible.',
    champs: [...identite, tel(true), { nom: 'produit', label: 'Véhicule', requis: true }, { nom: 'date', label: 'Date souhaitée', type: 'date', requis: true }, { nom: 'message', label: 'Message', type: 'zone' }],
  },
  rendezvous: {
    surtitre: 'Rendez-vous', titre: 'Prendre rendez-vous', bouton: 'Demander ce rendez-vous',
    intro: 'Vous pouvez venir au magasin sans rendez-vous. Pour être sûr d’être attendu, proposez une date : nous vous la confirmons.',
    champs: [...identite, tel(true), { nom: 'objet', label: 'Motif', type: 'choix', requis: true, options: ['Pièce automobile', 'Véhicule d’occasion', 'Autre demande'] }, { nom: 'date', label: 'Date souhaitée', type: 'date', requis: true, part: 2 }, { nom: 'moment', label: 'Moment', type: 'liste', options: ['Matin', 'Après-midi', 'Indifférent'], part: 2 }, { nom: 'message', label: 'Message', type: 'zone' }],
  },
  estimation: {
    surtitre: 'Estimation', titre: 'Décrivez votre véhicule', bouton: 'Envoyer ma demande d’estimation',
    intro: 'Aucun prix n’est calculé automatiquement : votre demande est étudiée, puis nous revenons vers vous.',
    champs: [...vehicule(true), { nom: 'km', label: 'Kilométrage', type: 'nombre', requis: true, aide: 'ex. 85000', part: 2 }, { nom: 'motorisation', label: 'Motorisation', requis: true, aide: 'ex. 1.5 dCi 90 ch', part: 2 }, { nom: 'etat', label: 'État général', type: 'choix', requis: true, options: ['Très bon', 'Bon', 'À rafraîchir', 'En panne ou accidenté'] }, { nom: 'message', label: 'Description', type: 'zone', aide: 'Entretien, défauts, options, contrôle technique…' }, { nom: 'photos', label: 'Photos du véhicule (6 maximum)', type: 'photos' }, ...identite, tel(true)],
  },
}

const an = new Date().getFullYear() + 1
/** Même règle côté navigateur et côté serveur. */
export function regle(c: Champ) {
  const vide = z.literal('')
  const texte = z.string().trim().max(c.type === 'zone' ? 3000 : 160, 'Texte trop long.')
  const base =
    c.type === 'email' ? texte.regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Adresse email invalide.')
    : c.type === 'tel' ? texte.regex(/^[+]?[\d\s.\-()]{8,20}$/, 'Numéro de téléphone invalide.')
    : c.type === 'annee' ? texte.refine((v) => /^\d{4}$/.test(v) && +v >= 1950 && +v <= an, 'Année invalide.')
    : c.type === 'nombre' ? texte.refine((v) => /^\d[\d\s]*$/.test(v) && +v.replace(/\s/g, '') < 2e6, 'Indiquez un nombre.')
    : c.type === 'date' ? texte.refine((v) => new Date(`${v}T23:59:59`) >= new Date(), 'Choisissez une date à venir.')
    : c.options ? texte.refine((v) => c.options!.includes(v), 'Choisissez une option.')
    : c.type === 'zone' && c.requis ? texte.min(10, 'Précisez votre demande (10 caractères minimum).')
    : texte
  return c.requis ? z.string().trim().min(1, 'Ce champ est obligatoire.').pipe(base) : z.union([vide, base])
}
export function verifie(type: TypeDemande, valeurs: Record<string, string>) {
  const erreurs: Record<string, string> = {}
  for (const c of formulaires[type].champs) {
    if (c.type === 'photos') continue
    const v = valeurs[c.nom] ?? ''
    if (!v && !c.requis) continue
    const r = regle(c).safeParse(v)
    if (!r.success) {
      const premier = r.error.issues[0]
      erreurs[c.nom] = premier.code === 'invalid_union' ? premier.errors.flat().at(-1)?.message ?? 'Valeur invalide.' : premier.message
    }
  }
  return erreurs
}
export function redige(type: TypeDemande, valeurs: Record<string, string>) {
  return formulaires[type].champs.filter((c) => c.type !== 'photos' && valeurs[c.nom]?.trim()).map((c) => `${c.label} : ${valeurs[c.nom].trim()}`).join('\n')
}
export const PHOTOS_MAX = 6
export const POIDS_MAX = 4_000_000
