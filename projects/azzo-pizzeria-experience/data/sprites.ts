/** Ingredient sprites (photo cutouts) — sizes from public/sprites/sprites.json. */
export const SPRITES = {
  'champignon-coupe': { src: '/sprites/champignon-coupe.webp', w: 480, h: 279 },
  'champignon-entier': { src: '/sprites/champignon-entier.webp', w: 420, h: 373 },
  'fromage-1': { src: '/sprites/fromage-1.webp', w: 237, h: 300 },
  'fromage-2': { src: '/sprites/fromage-2.webp', w: 300, h: 144 },
  'fromage-4': { src: '/sprites/fromage-4.webp', w: 291, h: 300 },
  'oignon-1': { src: '/sprites/oignon-1.webp', w: 243, h: 272 },
  'oignon-2': { src: '/sprites/oignon-2.webp', w: 252, h: 268 },
  'oignon-3': { src: '/sprites/oignon-3.webp', w: 320, h: 303 },
  'persil': { src: '/sprites/persil.webp', w: 341, h: 420 },
  'poivron-lamelle-1': { src: '/sprites/poivron-lamelle-1.webp', w: 360, h: 306 },
  'poivron-lamelle-2': { src: '/sprites/poivron-lamelle-2.webp', w: 241, h: 360 },
  'poivron-lamelle-3': { src: '/sprites/poivron-lamelle-3.webp', w: 360, h: 187 },
  'poivron-lamelle-4': { src: '/sprites/poivron-lamelle-4.webp', w: 214, h: 360 },
  'poivron-moitie-1': { src: '/sprites/poivron-moitie-1.webp', w: 400, h: 420 },
  'poivron-moitie-2': { src: '/sprites/poivron-moitie-2.webp', w: 414, h: 420 },
  'poivron-moitie-vert': { src: '/sprites/poivron-moitie-vert.webp', w: 400, h: 420 },
  'sauce-ruban': { src: '/sprites/sauce-ruban.webp', w: 363, h: 512 },
} as const

export type SpriteName = keyof typeof SPRITES
