import type { NomIcone } from '@/components/ui/commun'

export const pieces: { id: string; nom: string; court: string; texte: string; icone: NomIcone; image: string; alt: string }[] = [
  { id: 'moteur', nom: 'Pièces moteur', court: 'Moteur', texte: 'Des pièces automobiles pour répondre à vos besoins mécaniques.', icone: 'engine', image: 'engine-parts', alt: 'Courroies et poulies d’un moteur' },
  { id: 'boite', nom: 'Boîte de vitesses', court: 'Boîte de vitesses', texte: 'Éléments de transmission pour différentes marques et modèles.', icone: 'gear', image: 'spare-parts', alt: 'Mains au travail sur une pièce mécanique' },
  { id: 'carrosserie', nom: 'Pièces de carrosserie', court: 'Carrosserie', texte: 'Retrouvez les éléments nécessaires à votre véhicule.', icone: 'car', image: 'bodywork-parts', alt: 'Coupé bleu de profil' },
  { id: 'freinage', nom: 'Freinage', court: 'Freinage', texte: 'Des pièces de freinage pour rouler en toute confiance.', icone: 'brake', image: 'automotive-detail', alt: 'Professionnel penché sur un compartiment moteur' },
  { id: 'electricite', nom: 'Électricité', court: 'Électricité', texte: 'Composants électriques et éléments de démarrage.', icone: 'bolt', image: 'hero-car-2', alt: 'Voiture phares allumés dans la pénombre' },
  { id: 'accessoires', nom: 'Accessoires', court: 'Accessoires', texte: 'Les accessoires utiles pour l’entretien et le confort.', icone: 'accessory', image: 'automotive-parts', alt: 'Remplissage d’huile moteur' },
  { id: 'autres', nom: 'Pièces d’occasion et autres', court: 'Autres pièces', texte: 'Des pièces de seconde main et une recherche adaptée à votre besoin.', icone: 'wrench', image: 'store-interior', alt: 'Mur d’outils dans un atelier' },
]
