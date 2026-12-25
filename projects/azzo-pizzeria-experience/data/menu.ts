/**
 * La carte AZZO PIZZERIA — copie exacte de _build/build.py (site actuel).
 * Prix en euros TTC. Ne modifier ni prix ni ingrédient sans preuve.
 */

export type CategoryId = 'tomate' | 'creme' | 'boissons' | 'desserts'

export type MenuItem = {
  id: string
  category: CategoryId
  name: string
  /** prix en centimes */
  price: number
  description: string
  /** liste d'ingrédients lisible (pizzas uniquement) */
  ingredients: string[]
  /** choix proposés (parfum, couleur…) */
  choices?: { label: string; options: string[]; note?: string }
  special?: boolean
  alcohol?: boolean
}

type Raw = [name: string, euros: number, description: string]

const TOMATE: Raw[] = [
  ['Anchois', 9, 'Anchois, persillade.'],
  ['Fromage', 9, 'Emmental.'],
  ['Moitié/Moitié', 9, 'Moitié anchois, moitié fromage.'],
  ['Mozza', 10, 'Mozza, pesto.'],
  ['Champignon', 10, 'Champignons, emmental.'],
  ['Poivron', 10, 'Poivrons marinés, emmental.'],
  ['Thon', 11, 'Thon, emmental.'],
  ['Napolitaine', 11, 'Anchois, emmental.'],
  ['Chorizo', 11, 'Chorizo, emmental.'],
  ['Royale', 12, 'Jambon, champignons, emmental.'],
  ['Merguez', 12, 'Merguez fraîche, emmental.'],
  ['Marseillaise', 12, 'Anchois, tomates cerise, mozza, pesto.'],
  ['Italienne', 12, 'Jambon cru, tomate cerise, mozza, pesto.'],
  ['Végétarienne', 12, 'Poivrons marinés, oignons caramélisés, champignons, persillade, emmental.'],
  ['Corsica', 13, 'Figatelli, brousse, persillade, emmental.'],
  ['Indienne', 13, 'Épice curry, poulet, poivrons marinés, oignons caramélisés, emmental.'],
  ['Serano', 13, 'Jambon cru, brousse, pesto, pignons de pin, mozza.'],
  ['Arménienne', 14, 'Viande hachée cuisinée, poivrons marinés, persillade.'],
  ['Gourmet', 14, 'Viande hachée, roquefort, persillade, emmental.'],
  ['4 Fromages', 14, 'Mozza, fromage de chèvre, roquefort, emmental.'],
  ['La Carnivore', 14, 'Viande hachée, merguez fraîche, poulet, emmental.'],
]

const CREME: Raw[] = [
  ['Pissaladière', 10, 'Anchois, oignons caramélisés.'],
  ['Crémière', 11, 'Lardons, oignons caramélisés, emmental.'],
  ['Royale Blanche', 12, 'Jambon, champignons, emmental.'],
  ['Océane', 12, 'Thon, oignons caramélisés, persillade, emmental.'],
  ['Chèvre Miel', 13, 'Fromage de chèvre, miel, persillade, emmental.'],
  ['Serano Blanche', 13, 'Jambon cru, pesto, pignons de pin, mozza.'],
  ['Curry', 13, 'Crème de curry, poulet, oignons caramélisés, emmental.'],
  ['Forestière', 13, 'Poulet, champignons, oignons caramélisés, emmental.'],
  ['Gourmet Blanche', 14, 'Viande hachée, roquefort, persillade, emmental.'],
  ['Fromagère', 14, 'Mozza, fromage de chèvre, roquefort, emmental.'],
  ['Boursin', 14, 'Crème de Boursin, poulet, champignons, emmental.'],
  ['Norvégienne', 14, "Crème d'aneth, saumon fumé, zest de citron, emmental."],
  ['Tartiflette', 14, 'Pomme de terre, lardon, oignons caramélisés, reblochon, emmental.'],
  ['Super Norvégienne', 15, 'Saumon fumé, brousse, persillade, pignons de pin, mozza.'],
  ['Pizza du mois', 15, "Une pizza différente chaque mois avec des produits d'exception."],
]

const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

const toIngredients = (d: string) =>
  d
    .replace(/\.$/, '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

function pizzas(rows: Raw[], category: 'tomate' | 'creme'): MenuItem[] {
  return rows.map(([name, euros, description]) => {
    const special = name === 'Pizza du mois'
    return {
      id: `${category}-${slug(name)}`,
      category,
      name,
      price: euros * 100,
      description,
      ingredients: special ? [] : toIngredients(description),
      special,
    }
  })
}

export const MENU: MenuItem[] = [
  ...pizzas(TOMATE, 'tomate'),
  ...pizzas(CREME, 'creme'),
  {
    id: 'boisson-canette',
    category: 'boissons',
    name: 'Canette soda',
    price: 200,
    description: 'Coca-Cola, Coca-Cola Zero, Coca-Cola Cherry, Ice Tea, Schweppes Agrumes, etc.',
    ingredients: [],
    choices: {
      label: 'Boisson',
      options: ['Coca-Cola', 'Coca-Cola Zero', 'Coca-Cola Cherry', 'Ice Tea', 'Schweppes Agrumes', 'Autre (à préciser au téléphone)'],
    },
  },
  {
    id: 'boisson-bouteille',
    category: 'boissons',
    name: 'Bouteille soda',
    price: 350,
    description: 'Coca-Cola, Coca-Cola Zero, Ice Tea, Orangina.',
    ingredients: [],
    choices: { label: 'Boisson', options: ['Coca-Cola', 'Coca-Cola Zero', 'Ice Tea', 'Orangina'] },
  },
  {
    id: 'boisson-vin',
    category: 'boissons',
    name: 'Bouteille de vin',
    price: 800,
    description: 'Rouge, rosé.',
    ingredients: [],
    choices: { label: 'Vin', options: ['Rouge', 'Rosé'] },
    alcohol: true,
  },
  {
    id: 'boisson-eau',
    category: 'boissons',
    name: "Bouteille d'eau",
    price: 150,
    description: '',
    ingredients: [],
  },
  {
    id: 'dessert-tiramisu',
    category: 'desserts',
    name: 'Tiramisu',
    price: 400,
    description: "Parfums : Spéculoos, Nutella, Oreo. D'autres parfums selon les disponibilités du moment.",
    ingredients: [],
    choices: {
      label: 'Parfum',
      options: ['Spéculoos', 'Nutella', 'Oreo'],
      note: "D'autres parfums selon les disponibilités du moment.",
    },
  },
]

export const CATEGORIES: { id: CategoryId; label: string; short: string; intro: string }[] = [
  { id: 'tomate', label: 'Base tomate', short: 'Tomate', intro: 'Sur toutes nos pizzas : olives dénoyautées & origan.' },
  { id: 'creme', label: 'Base crème', short: 'Crème', intro: 'Sur toutes nos pizzas : olives dénoyautées & origan.' },
  { id: 'boissons', label: 'Boissons', short: 'Boissons', intro: '' },
  { id: 'desserts', label: 'Desserts', short: 'Desserts', intro: '' },
]

export const SUPPLEMENT_PRICE = 100

export const isPizza = (i: MenuItem) => i.category === 'tomate' || i.category === 'creme'

export const PIZZAS = MENU.filter(isPizza)
export const PIZZA_COUNT = PIZZAS.length
export const CHEAPEST_PIZZA = Math.min(...PIZZAS.map((p) => p.price))

/** Ingrédients présents sur la carte, pour le filtre et les suppléments (dérivés des compositions). */
export const INGREDIENTS: string[] = Array.from(
  new Set(PIZZAS.flatMap((p) => p.ingredients.map((i) => i.replace(/^./, (c) => c.toUpperCase())))),
).sort((a, b) => a.localeCompare(b, 'fr'))

/** Filtres rapides : ingrédients les plus demandés, présents dans les compositions de la carte. */
export const QUICK_FILTERS = [
  'Mozza',
  'Fromage de chèvre',
  'Roquefort',
  'Champignons',
  'Poivrons marinés',
  'Oignons caramélisés',
  'Jambon cru',
  'Poulet',
  'Viande hachée',
  'Merguez fraîche',
  'Saumon fumé',
  'Anchois',
] as const

export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export const VEGETARIENNE = MENU.find((m) => m.id === 'tomate-vegetarienne')!
