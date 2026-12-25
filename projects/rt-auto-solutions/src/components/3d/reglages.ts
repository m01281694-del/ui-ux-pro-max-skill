/** Réglages du showroom : teintes, plans de caméra et mouvement des pièces. */

export const teintes = [
  { id: 'rouge', nom: 'Rouge RT', hex: '#9d0410', metal: 0.75, rugosite: 0.3 },
  { id: 'noir', nom: 'Noir profond', hex: '#0b0c0f', metal: 0.6, rugosite: 0.24 },
  { id: 'argent', nom: 'Argent', hex: '#9ea3aa', metal: 0.95, rugosite: 0.32 },
  { id: 'blanc', nom: 'Blanc nacré', hex: '#e9e7e2', metal: 0.1, rugosite: 0.35 },
  { id: 'bleu', nom: 'Bleu nuit', hex: '#0a2350', metal: 0.8, rugosite: 0.3 },
] as const
export type Teinte = (typeof teintes)[number]['id']

export const jantes = [
  { id: 'chrome', nom: 'Chrome', hex: '#d9dce0', rugosite: 0.12 },
  { id: 'noires', nom: 'Noires', hex: '#0c0d0f', rugosite: 0.35 },
  { id: 'bronze', nom: 'Bronze', hex: '#8a5a2b', rugosite: 0.28 },
] as const
export type Jantes = (typeof jantes)[number]['id']

export const lumieres = [
  { id: 'studio', nom: 'Studio', fond: '#0b0b0d', cle: 1, rouge: 0.55 },
  { id: 'nuit', nom: 'Nuit rouge', fond: '#080506', cle: 0.28, rouge: 2.4 },
] as const
export type Lumiere = (typeof lumieres)[number]['id']

export type Choix = { teinte: Teinte; jantes: Jantes; lumiere: Lumiere }

type Plan = {
  /** Azimut et élévation en degrés, distance en mètres. */
  az: number; el: number; d: number
  /** Hauteur visée. */
  y: number
  /** Décalage du cadre (part de la largeur / hauteur) : grand écran, puis téléphone. */
  large: [number, number]; etroit: [number, number]
  /** Recul supplémentaire en portrait. */
  recul: number
}

/** Un plan par étape du défilement. */
export const plans: Plan[] = [
  { az: 41, el: 5, d: 6.7, y: 0.5, large: [0.17, 0.02], etroit: [0, 0.215], recul: 1 },
  { az: 64, el: 21, d: 9.4, y: 0.72, large: [0.13, 0], etroit: [0, 0.215], recul: 1.12 },
  { az: 158, el: 8, d: 7.3, y: 0.5, large: [0.14, 0.02], etroit: [0, 0.215], recul: 1 },
  { az: 404, el: 9, d: 7, y: 0.48, large: [0.13, 0.03], etroit: [0, 0.23], recul: 1 },
]

type V = [number, number, number]
/** Déplacement de chaque pièce dans l'éclaté (repère du modèle : x côté, y arrière, z haut). */
export const eclate: Record<string, V> = {
  BodyHood: [0, -0.75, 0.62],
  BodyDoorLColor1: [1.05, -0.1, 0.18],
  BodyDoorRColor1: [-1.05, -0.1, 0.18],
  BodyRearPanelsColor1: [0, 0.95, 0.3],
  BodyPillars: [0, 0, 0.62],
  BodyRoofPanel: [0, 0.05, 1.08],
  BodyWindshield: [0, -0.35, 0.98],
  BodyWindshieldGasket: [0, -0.35, 0.98],
  BodyWindshieldWipers: [0, -0.5, 0.7],
  BodyWindshieldWipersBase: [0, -0.5, 0.7],
  BodyPanelsColor2: [0, 0, -0.02],
  WheelFrontL: [0.42, -0.25, 0],
  WheelRearL: [0.42, 0.25, 0],
  WheelFrontR: [-0.42, -0.25, 0],
  WheelRearR: [-0.42, 0.25, 0],
}
/** Écart supplémentaire de la jante et du pneu, pour dégager le frein. */
export const ecartRoue = 0.5

/** Repères cliquables de l'éclaté : catégorie de pièce et objet visé (en son centre). */
export const reperes = [
  { piece: 'carrosserie', nom: 'Carrosserie', objet: 'BodyRearPanelsColor1' },
  { piece: 'freinage', nom: 'Freinage', objet: 'WheelFrontLBrakeDisc' },
  { piece: 'electricite', nom: 'Électricité', objet: 'BodyHeadlights' },
  { piece: 'accessoires', nom: 'Accessoires', objet: 'BodyDoorLMirror' },
  { piece: 'moteur', nom: 'Moteur', objet: 'Engine' },
]
