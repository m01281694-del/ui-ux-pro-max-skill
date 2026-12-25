export type Vehicule = {
  slug: string
  marque: string
  modele: string
  annee: number
  prix: number
  km: number
  energie: 'Essence' | 'Diesel' | 'Hybride' | 'Électrique'
  boite: 'Manuelle' | 'Automatique'
  puissance: string
  type: string
  portes: number
  couleur: string
  description: string
  equipements: string[]
  disponibilite: 'Disponible' | 'Réservé' | 'Vendu'
  photos: { src: string; w: number; h: number; alt: string }[]
  /** Fiche d'exemple : le site l'indique partout et n'affiche pas de disponibilité. */
  exemple: boolean
}

const photos = (nom: string, alt: string, w: number, h: number) => [
  { src: `/img/vehicules/${nom}-1.webp`, w, h, alt },
  { src: `/img/vehicules/${nom}-2.webp`, w: 900, h: 600, alt: `${alt}, détail de l’avant` },
  { src: `/img/vehicules/${nom}-3.webp`, w: 900, h: 600, alt: `${alt}, détail de la carrosserie` },
]
const description = 'Fiche d’exemple. Elle montre comment vos véhicules seront présentés : photos, caractéristiques, équipements et description. Remplacez-la par un véhicule réel de votre stock.'

/** Exemples de présentation : aucun de ces véhicules n'est à vendre. */
export const vehicules: Vehicule[] = [
  { slug: 'exemple-volkswagen-polo', marque: 'Volkswagen', modele: 'Polo', annee: 2017, prix: 10900, km: 74000, energie: 'Essence', boite: 'Manuelle', puissance: '90 ch', type: 'Citadine', portes: 5, couleur: 'Bleu', description, equipements: [], disponibilite: 'Disponible', exemple: true, photos: photos('polo', 'Citadine bleue vue de trois quarts', 1800, 1200) },
  { slug: 'exemple-toyota-rav4', marque: 'Toyota', modele: 'RAV4', annee: 2019, prix: 24900, km: 68000, energie: 'Hybride', boite: 'Automatique', puissance: '218 ch', type: 'SUV', portes: 5, couleur: 'Argent', description, equipements: [], disponibilite: 'Disponible', exemple: true, photos: photos('rav4', 'SUV argent stationné devant des arbres', 1800, 1122) },
  { slug: 'exemple-nissan-juke', marque: 'Nissan', modele: 'Juke', annee: 2020, prix: 16500, km: 45000, energie: 'Essence', boite: 'Manuelle', puissance: '117 ch', type: 'SUV', portes: 5, couleur: 'Gris', description, equipements: [], disponibilite: 'Disponible', exemple: true, photos: photos('juke', 'SUV compact gris de nuit, phares allumés', 1400, 1750) },
  { slug: 'exemple-audi-q5', marque: 'Audi', modele: 'Q5', annee: 2018, prix: 27900, km: 82000, energie: 'Diesel', boite: 'Automatique', puissance: '190 ch', type: 'SUV', portes: 5, couleur: 'Blanc', description, equipements: [], disponibilite: 'Disponible', exemple: true, photos: photos('q5', 'SUV blanc de face sur une route enneigée', 900, 1125) },
  { slug: 'exemple-bmw-serie-4', marque: 'BMW', modele: 'Série 4', annee: 2016, prix: 21900, km: 98000, energie: 'Diesel', boite: 'Automatique', puissance: '190 ch', type: 'Coupé', portes: 2, couleur: 'Bleu', description, equipements: [], disponibilite: 'Disponible', exemple: true, photos: photos('serie4', 'Coupé bleu de profil', 1200, 799) },
  { slug: 'exemple-audi-a4', marque: 'Audi', modele: 'A4', annee: 2014, prix: 13900, km: 126000, energie: 'Diesel', boite: 'Manuelle', puissance: '150 ch', type: 'Berline', portes: 4, couleur: 'Argent', description, equipements: [], disponibilite: 'Disponible', exemple: true, photos: photos('a4', 'Berline argent sous un ciel nuageux', 900, 600) },
]

export const euros = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
export const kms = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} km`
export const nomVehicule = (v: Vehicule) => `${v.marque} ${v.modele}`
