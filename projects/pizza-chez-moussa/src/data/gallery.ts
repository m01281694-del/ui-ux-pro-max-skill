/**
 * Galerie. authentic: true = vraie photo du restaurant.
 * Les autres sont des photos d'illustration sous licence libre (Unsplash / Pexels), signalées comme telles.
 * Pour les remplacer : déposer <nom>.webp et <nom>-s.webp dans public/img/photo/, puis lancer scripts/images.mjs.
 */
export interface GalleryItem {
  src: string
  w: number
  h: number
  alt: string
  caption: string
  authentic?: boolean
  /** Hauteur relative dans la bande (1 = pleine hauteur) et décalage vertical. */
  size: number
  y: number
}
export const gallery: GalleryItem[] = [
  { src: 'enseigne', w: 1533, h: 457, alt: 'Enseigne lumineuse « Pizza au feu de bois, Chez Moussa » de nuit', caption: 'L’enseigne, avenue de Saint-Antoine', authentic: true, size: 0.5, y: 0.12 },
  { src: 'four3', w: 1100, h: 1467, alt: 'Pizza qui cuit devant les flammes', caption: 'Face aux flammes', size: 1, y: 0 },
  { src: 'chevre', w: 942, h: 801, alt: 'Pizza au chèvre et aux olives noires, dans sa boîte à emporter', caption: 'Prête à emporter', authentic: true, size: 0.74, y: 0.14 },
  { src: 'comptoir', w: 775, h: 836, alt: 'Comptoir vitré du restaurant avec des pizzas prêtes et des boîtes empilées', caption: 'Le comptoir', authentic: true, size: 0.78, y: 0.22 },
  { src: 'pate', w: 1600, h: 1067, alt: 'Mains qui étalent une pâte farinée', caption: 'La pâte', size: 0.62, y: 0.06 },
  { src: 'fil', w: 1100, h: 1466, alt: 'Part de pizza soulevée avec des fils de fromage', caption: 'La première part', size: 0.92, y: 0.08 },
  { src: 'four5', w: 1600, h: 1231, alt: 'Four à bois allumé', caption: 'Le feu', size: 0.6, y: 0.4 },
  { src: 'trio', w: 1100, h: 1375, alt: 'Trois pizzas sur une table, vues du dessus', caption: 'À partager', size: 1, y: 0 },
]
export const photoCredits =
  'Photos et vidéos d’illustration : contributeurs Unsplash et Pexels (licences libres). Enseigne et comptoir : Pizza chez Moussa.'
