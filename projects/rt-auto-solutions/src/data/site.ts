/**
 * Toutes les informations du garage, à un seul endroit.
 * Laisser `null` ce qui n'est pas confirmé : le site affiche « À compléter »
 * et n'affiche pas les boutons qui en dépendent (appel, itinéraire).
 */
export const site = {
  nom: 'RT AUTO SOLUTIONS',
  slogan: 'De la pièce au véhicule, nous avons la solution.',
  depuis: 2005,
  siret: '837 476 860 00031',
  telephone: null as string | null,
  email: 'rtautosolutions13@gmail.com',
  adresse: null as string | null,
  horaires: null as string | null,
  reseaux: [] as { nom: string; url: string }[],
  /** Bandeau du bas de page tant que les contenus sont des exemples. */
  maquette: true,
  /** Autorise les moteurs de recherche. À passer à `true` à la mise en ligne définitive. */
  indexable: false,
}

/** Services : seuls ceux marqués `actif` apparaissent sur le site. */
export const services = {
  piecesNeuves: { nom: 'Pièces neuves', actif: true },
  piecesOccasion: { nom: 'Pièces d’occasion', actif: true },
  vente: { nom: 'Vente de véhicules', actif: true },
  colis: { nom: 'Envoi par colis', actif: true },
  /** Page /estimation : reprise ou achat du véhicule d'un particulier. */
  estimation: { nom: 'Estimer mon véhicule', actif: true },
  depotVente: { nom: 'Dépôt-vente', actif: false },
  entretien: { nom: 'Entretien', actif: false },
  reparation: { nom: 'Réparation', actif: false },
  diagnostic: { nom: 'Diagnostic', actif: false },
  carrosserie: { nom: 'Carrosserie', actif: false },
}

/** Durées de garantie, ex. « 3 mois ». `null` = « À préciser ». */
export const garanties = {
  newParts: null as string | null,
  usedParts: null as string | null,
  vehicles: null as string | null,
}
