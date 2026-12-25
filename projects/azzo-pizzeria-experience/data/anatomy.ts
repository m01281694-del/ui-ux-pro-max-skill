import type { SpriteName } from './sprites'

/**
 * La Végétarienne, décomposée : sa composition réelle (carte AZZO) —
 * base tomate, poivrons marinés, oignons caramélisés, champignons, persillade, emmental,
 * + olives dénoyautées & origan comme sur toutes les pizzas.
 */
export const GROUPS = [
  { id: 'sauce', label: 'Sauce tomate', action: { type: 'category', value: 'tomate' } },
  { id: 'emmental', label: 'Emmental', action: { type: 'ingredient', value: 'Emmental' } },
  { id: 'poivrons', label: 'Poivrons marinés', action: { type: 'ingredient', value: 'Poivrons marinés' } },
  { id: 'champignons', label: 'Champignons', action: { type: 'ingredient', value: 'Champignons' } },
  { id: 'oignons', label: 'Oignons caramélisés', action: { type: 'ingredient', value: 'Oignons caramélisés' } },
  { id: 'persillade', label: 'Persillade', action: { type: 'ingredient', value: 'Persillade' } },
  { id: 'olives', label: 'Olives dénoyautées & origan', action: { type: 'all', value: '' } },
] as const

export type GroupId = (typeof GROUPS)[number]['id']
export type GroupAction = (typeof GROUPS)[number]['action']

export type Layer = 'near' | 'mid' | 'far'

/**
 * Hand-placed composition of the exploded state, in normalised screen space
 * (u: -1 left → 1 right, v: -1 bottom → 1 top), size = fraction of the frame height.
 */
export type PieceDef = {
  group: GroupId
  sprite: SpriteName | 'olive'
  layer: Layer
  u: number
  v: number
  size: number
  rot?: number
  anchor?: boolean
  /** label anchors on tall screens: a left / right zig-zag that stays clear of the header and the captions */
  pu?: number
  pv?: number
}

export const PIECES: PieceDef[] = [
  // focus layer — label anchors first
  { group: 'sauce', sprite: 'sauce-ruban', layer: 'mid', u: -0.56, v: 0.5, size: 0.3, rot: -0.35, anchor: true, pu: 0.5, pv: 0.36 },
  { group: 'emmental', sprite: 'fromage-4', layer: 'mid', u: 0.52, v: 0.52, size: 0.15, rot: 0.2, anchor: true, pu: -0.52, pv: 0.21 },
  { group: 'poivrons', sprite: 'poivron-moitie-1', layer: 'mid', u: -0.64, v: -0.04, size: 0.2, rot: 0.4, anchor: true, pu: -0.5, pv: -0.09 },
  { group: 'champignons', sprite: 'champignon-coupe', layer: 'mid', u: 0.62, v: 0.08, size: 0.15, rot: -0.25, anchor: true, pu: 0.52, pv: 0.06 },
  { group: 'oignons', sprite: 'oignon-3', layer: 'mid', u: -0.36, v: -0.5, size: 0.15, rot: 0.1, anchor: true, pu: -0.46, pv: -0.33 },
  { group: 'persillade', sprite: 'persil', layer: 'mid', u: 0.4, v: -0.46, size: 0.17, rot: -0.5, anchor: true, pu: 0.5, pv: -0.22 },
  { group: 'olives', sprite: 'olive', layer: 'mid', u: 0.04, v: 0.64, size: 0.075, anchor: true, pu: -0.5, pv: 0.5 },
  { group: 'poivrons', sprite: 'poivron-lamelle-1', layer: 'mid', u: 0.2, v: 0.34, size: 0.12, rot: 0.6 },
  { group: 'poivrons', sprite: 'poivron-lamelle-4', layer: 'mid', u: -0.2, v: 0.27, size: 0.13, rot: -0.3 },
  { group: 'champignons', sprite: 'champignon-entier', layer: 'mid', u: -0.64, v: -0.44, size: 0.12, rot: 0.25 },
  { group: 'emmental', sprite: 'fromage-1', layer: 'mid', u: 0.22, v: -0.16, size: 0.1, rot: -0.2 },
  { group: 'oignons', sprite: 'oignon-1', layer: 'mid', u: 0.66, v: -0.22, size: 0.11, rot: 0.5 },
  { group: 'olives', sprite: 'olive', layer: 'mid', u: -0.3, v: 0.08, size: 0.06 },
  { group: 'olives', sprite: 'olive', layer: 'mid', u: 0.32, v: 0.1, size: 0.06 },
  { group: 'poivrons', sprite: 'poivron-lamelle-3', layer: 'mid', u: -0.05, v: -0.3, size: 0.1, rot: 0.2 },
  { group: 'poivrons', sprite: 'poivron-moitie-vert', layer: 'mid', u: 0.92, v: 0.56, size: 0.14, rot: -0.6 },
  { group: 'emmental', sprite: 'fromage-2', layer: 'mid', u: -0.9, v: 0.5, size: 0.1, rot: 0.3 },
  // far layer
  { group: 'poivrons', sprite: 'poivron-lamelle-2', layer: 'far', u: -0.12, v: 0.76, size: 0.07, rot: 0.8 },
  { group: 'oignons', sprite: 'oignon-2', layer: 'far', u: 0.38, v: 0.8, size: 0.07 },
  { group: 'champignons', sprite: 'champignon-entier', layer: 'far', u: -0.45, v: 0.82, size: 0.07, rot: -0.4 },
  { group: 'olives', sprite: 'olive', layer: 'far', u: 0.66, v: 0.78, size: 0.04 },
  { group: 'olives', sprite: 'olive', layer: 'far', u: -0.72, v: 0.76, size: 0.04 },
  { group: 'persillade', sprite: 'persil', layer: 'far', u: -0.95, v: 0.18, size: 0.08, rot: 1.1 },
  { group: 'emmental', sprite: 'fromage-4', layer: 'far', u: 0.95, v: -0.06, size: 0.06, rot: 0.7 },
  { group: 'poivrons', sprite: 'poivron-lamelle-1', layer: 'far', u: 0.1, v: 0.92, size: 0.06, rot: -1.2 },
  { group: 'olives', sprite: 'olive', layer: 'far', u: -0.15, v: 0.5, size: 0.04 },
  { group: 'champignons', sprite: 'champignon-coupe', layer: 'far', u: 0.55, v: 0.26, size: 0.06, rot: 0.9 },
  { group: 'oignons', sprite: 'oignon-1', layer: 'far', u: -0.62, v: 0.26, size: 0.06, rot: -0.7 },
  { group: 'poivrons', sprite: 'poivron-moitie-2', layer: 'far', u: 0.28, v: 0.62, size: 0.07, rot: 0.3 },
  // near layer (out of focus, partly off-frame)
  { group: 'poivrons', sprite: 'poivron-moitie-2', layer: 'near', u: -0.98, v: -0.78, size: 0.42, rot: -0.5 },
  { group: 'champignons', sprite: 'champignon-coupe', layer: 'near', u: 1.0, v: -0.72, size: 0.34, rot: 0.6 },
  { group: 'oignons', sprite: 'oignon-3', layer: 'near', u: 0.92, v: 0.88, size: 0.3, rot: -0.3 },
  { group: 'sauce', sprite: 'sauce-ruban', layer: 'near', u: -0.86, v: 0.98, size: 0.44, rot: 2.6 },
  { group: 'emmental', sprite: 'fromage-1', layer: 'near', u: 0.16, v: -0.98, size: 0.28, rot: 0.4 },
]

export const LAYER_Z: Record<Layer, number> = { near: 4.4, mid: 0.6, far: -3.6 }

/** Pizza in the background frame (explosion-fond.jpg, 2016 × 1152): centre and radii, normalised. */
export const PIZZA_ELLIPSE = { cx: -0.004, cy: 0.038, rx: 0.4216, ry: 0.321, imageAspect: 2016 / 1152 }

/** Scroll choreography (fractions of the pinned section). */
export const PHASE = {
  burst: [0.1, 0.42],
  orbit: [0.36, 0.78],
  labels: [0.38, 0.74],
  gather: [0.76, 0.93],
} as const
