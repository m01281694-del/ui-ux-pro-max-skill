/**
 * Images du site. `real: true` = photo réelle d'AZZO PIZZERIA (affichée sans agrandissement au-delà
 * de sa taille d'origine). Les photos d'illustration et visuels IA sont signalés comme tels.
 */

export type Photo = {
  src: string
  w: number
  h: number
  alt: string
  caption?: string
  kind: 'real' | 'illustration' | 'ai'
  credit?: string
}

export const REAL: Record<string, Photo> = {
  gratinee: {
    src: '/img/pizza-gratinee.jpg', w: 355, h: 370, kind: 'real', caption: 'Généreuse',
    alt: 'Pizza AZZO généreusement garnie et gratinée, dans sa boîte à emporter',
  },
  fourCuisson: {
    src: '/img/four-cuisson.jpg', w: 355, h: 437, kind: 'real', caption: 'Au four',
    alt: 'Pizza en cuisson dans le four de la pizzeria AZZO',
  },
  blanche: {
    src: '/img/pizza-blanche.jpg', w: 354, h: 370, kind: 'real', caption: 'Croustillante',
    alt: 'Pizza AZZO aux olives, dans sa boîte à emporter',
  },
  fourSortie: {
    src: '/img/four-sortie.jpg', w: 354, h: 437, kind: 'real', caption: 'Tout juste sortie',
    alt: 'Pizza AZZO tout juste sortie du four, sur la pelle',
  },
  champignons: {
    src: '/img/pizza-champignons.jpg', w: 298, h: 320, kind: 'real', caption: 'Bord doré',
    alt: 'Pizza AZZO aux champignons et olive, bord doré et croustillant',
  },
  boite: {
    src: '/img/pizza-boite.jpg', w: 355, h: 437, kind: 'real', caption: 'Prête à emporter',
    alt: 'Pizza AZZO prête à emporter dans sa boîte',
  },
  hero: {
    src: '/img/pizza-hero.jpg', w: 355, h: 370, kind: 'real', caption: 'Du four à votre table',
    alt: 'Pizza AZZO dans sa boîte',
  },
  vegetarienne: {
    src: '/img/vegetarienne.jpg', w: 1080, h: 1081, kind: 'real', caption: 'La Végétarienne',
    alt: 'La Végétarienne d’AZZO dans sa boîte : poivrons, champignons, oignons, olives et origan sur fromage fondu',
  },
  devanture: {
    src: '/img/devanture.jpg', w: 1080, h: 1613, kind: 'real', caption: '159 av. François-Mitterrand',
    alt: "Devanture d'AZZO PIZZERIA de nuit aux Pennes-Mirabeau, enseigne verte illuminée, 159 avenue François-Mitterrand",
  },
  logo: { src: '/img/logo.jpg', w: 234, h: 234, kind: 'real', alt: 'Logo AZZO PIZZERIA' },
}

export const AI: Record<string, Photo> = {
  still: {
    src: '/img/film-still-2016.webp', w: 2016, h: 1152, kind: 'ai', caption: 'Le fromage qui file',
    alt: 'Une part de pizza soulevée, le fromage fondu file (image générée par IA)',
  },
  poster: {
    src: '/img/film-poster-2016.webp', w: 2016, h: 1152, kind: 'ai', caption: 'La Végétarienne, version film',
    alt: 'Pizza garnie de poivrons, champignons et olives sur une ardoise (image générée par IA)',
  },
  explosion: {
    src: '/img/explosion-fond.jpg', w: 2016, h: 1152, kind: 'ai',
    alt: 'Pizza garnie sur une ardoise, dans la pénombre (image générée par IA)',
  },
}

/** Photos d'illustration (Unsplash, licence Unsplash) — elles ne montrent pas AZZO. */
export const STORY_PHOTOS: Record<string, Photo> = {
  dough: { src: '/story/dough.jpg', w: 2000, h: 1333, kind: 'illustration', credit: 'Patrick Fore / Unsplash', alt: 'Boule de pâte farinée sur fond noir, nuage de farine' },
  sauce: { src: '/story/sauce.jpg', w: 1300, h: 1950, kind: 'illustration', credit: 'Nahima Aparicio / Unsplash', alt: 'Sauce tomate étalée à la louche sur une pâte à pizza' },
  stretch: { src: '/story/stretch.jpg', w: 2000, h: 1388, kind: 'illustration', credit: 'Juan Manuel Núñez Méndez / Unsplash', alt: 'Mains étalant une pâte à pizza sur un plan fariné' },
  hands: { src: '/story/hands.jpg', w: 1300, h: 1963, kind: 'illustration', credit: 'Arturrro / Unsplash', alt: 'Mains tenant une boule de pâte' },
  oregano: { src: '/story/oregano.jpg', w: 1300, h: 1950, kind: 'illustration', credit: 'Maria Kovalets / Unsplash', alt: 'Origan séché dans une cuillère en bois' },
}

/** Crédits des visuels d'ingrédients de l'animation (photos détourées). */
export const SPRITE_CREDITS = [
  'Poivrons : Mustafa akın / Unsplash',
  'Champignons : Haci, Kurt z / Unsplash',
  'Fromage : Louis Hansel / Unsplash',
  'Persil : Shaun Meintjes / Unsplash',
  'Sauce : Andrew Nalyvaiko / Unsplash',
  'Poivrons marinés et oignons caramélisés : visuels générés par IA',
  'Olives : modélisées en 3D',
]
