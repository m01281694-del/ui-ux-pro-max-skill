import { menu, type MenuItem } from './menu'

/** Réglages visuels des signatures. Noms, prix et compositions viennent de menu.ts. */
interface Look {
  slug: string
  w: number
  h: number
  /** Teinte du halo derrière la pizza. */
  glow: string
  /** La photo d'origine est coupée à droite : elle doit toucher le bord de l'écran. */
  bleed?: boolean
  /** Vue du dessus : la pizza peut tourner sur elle-même. */
  spin?: boolean
}
const looks: Record<string, Look> = {
  Raclette: { slug: 'raclette', w: 1400, h: 1269, glow: '#8a5a1c', bleed: true },
  Norvégienne: { slug: 'norvegienne', w: 1400, h: 1373, glow: '#a13a1a', spin: true },
  Tahitienne: { slug: 'tahitienne', w: 1350, h: 1302, glow: '#a87512', spin: true },
  Bianca: { slug: 'bianca', w: 835, h: 864, glow: '#4d5a1c', spin: true },
  Végétarienne: { slug: 'vegetarienne', w: 1400, h: 1473, glow: '#a3420f', spin: true },
  Chorizo: { slug: 'chorizo', w: 1394, h: 1602, glow: '#b01c1c', bleed: true },
  Américaine: { slug: 'americaine', w: 1400, h: 855, glow: '#8f3512' },
  Hawaïenne: { slug: 'hawaienne', w: 1400, h: 1314, glow: '#b07a14', spin: true },
  Boursin: { slug: 'boursin', w: 1231, h: 1119, glow: '#7d5a24', spin: true },
}

const items = menu.find((c) => c.id === 'signatures-carte')!.groups.flatMap((g) => g.items)

export const moussa = items.find((x) => x.name === 'Moussa')!
export const moussaIngredients = ['Sauce forestière', 'Emmental', 'Mozzarella', 'Chèvre', 'Amandes', 'Miel après cuisson']
export const signatures: (MenuItem & Look)[] = items.filter((x) => looks[x.name]).map((x) => ({ ...x, ...looks[x.name]! }))
