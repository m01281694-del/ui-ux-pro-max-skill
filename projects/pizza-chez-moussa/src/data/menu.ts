/**
 * LA CARTE. Pour modifier un prix ou un nom, changer la ligne correspondante, rien d'autre.
 *  - price : en euros (6.5 s'affiche « 6,50 € »)
 *  - desc  : composition telle que publiée par le restaurant sur son site actuel.
 *            Sans desc, seuls le nom et le prix s'affichent.
 */
export interface MenuItem {
  name: string
  price: number
  desc?: string
  /** Photo dédiée (public/img/menu/<photo>.webp). Sinon, celle de la catégorie. */
  photo?: string
  star?: boolean
}
export interface MenuGroup {
  title: string
  note?: string
  items: MenuItem[]
}
export interface MenuCategory {
  id: string
  label: string
  photo: string
  photoAlt: string
  groups: MenuGroup[]
}

/** Passer à false pour masquer toutes les compositions sauf celle de la Moussa. */
export const SHOW_COMPOSITIONS = true

const i = (name: string, price: number, desc?: string, extra?: Partial<MenuItem>): MenuItem => ({ name, price, desc, ...extra })

export const menu: MenuCategory[] = [
  {
    id: 'classiques',
    label: 'Classiques',
    photo: 'tomate',
    photoAlt: 'Pizza à la tomate, croûte dorée et basilic',
    groups: [
      {
        title: 'Base tomate',
        items: [
          i('Fromage', 7, 'Tomate, emmental'),
          i('Anchois', 7, 'Tomate, anchois'),
          i('Napolitaine', 8, 'Tomate, fromage, anchois'),
          i('Mozzarella', 8, 'Tomate, emmental, mozzarella'),
          i('Champignons', 8, 'Tomate, emmental, champignons'),
          i('Chèvre', 8, 'Tomate, emmental, fromage de chèvre'),
          i('Poivron mozzarella', 8, 'Tomate, emmental, mozzarella, poivrons'),
          i('Royale', 11, 'Tomate, emmental, mozzarella, champignons, jambon'),
          i('4 fromages', 11, 'Tomate, emmental, mozzarella, chèvre, roquefort'),
          i('Arménienne', 11, 'Tomate, emmental, poivron, oignon, viande hachée, sauce algérienne'),
          i('Orientale', 11, 'Tomate, emmental, poivron, oignon, merguez'),
          i('Kebab', 12, 'Tomate, emmental, mozzarella, poivron, poulet, kebab'),
          i('Burger', 12, 'Tomate, emmental, viande hachée, oignon, sauce algérienne'),
          i('Thon', 12, 'Tomate, emmental, thon, oignon rouge'),
          i('Saumon', 12, 'Tomate, emmental, mozzarella, oignon, saumon, rondelle de citron, persil'),
        ],
      },
      {
        title: 'Base crème fraîche',
        items: [
          // Composition à confirmer : l'ancien site ne mentionne pas de jambon, l'affiche Google si.
          i('Crémière', 10),
          i('Saumon', 12, 'Crème fraîche, emmental, mozzarella, oignon rouge, saumon'),
          i('Chèvre miel', 12, 'Crème fraîche, emmental, chèvre, miel'),
          i('Thon', 12, 'Crème fraîche, emmental, oignon rouge, thon'),
          i('Poulet curry', 12, 'Crème fraîche, emmental, mozzarella, oignon, poulet, sauce curry'),
          i('Tartiflette', 12, 'Crème fraîche, emmental, oignon, reblochon, pomme de terre, jambon'),
          i('Poulet patate', 12, 'Crème fraîche, emmental, oignon, pomme de terre, poulet'),
          i('Kebab', 12, 'Crème fraîche, emmental, mozzarella, poulet, kebab'),
          i('Viande hachée', 12, 'Crème fraîche, emmental, viande hachée'),
        ].map((item) => ({ ...item, photo: 'creme' })),
      },
    ],
  },
  {
    id: 'signatures-carte',
    label: 'Signatures',
    photo: 'sig-moussa',
    photoAlt: 'Pizza signature au fromage de chèvre fondu',
    groups: [
      {
        title: 'Forestières',
        note: 'Sur une base de sauce forestière',
        items: [
          i('Moussa', 14, 'Sauce forestière, emmental, mozzarella, chèvre, amandes, miel après cuisson', { photo: 'sig-moussa', star: true }),
          i('Raclette', 14, 'Sauce forestière, emmental, camembert, pomme de terre, oignons rouges, lardons fumés', { photo: 'sig-raclette' }),
          i('Norvégienne', 14, 'Sauce forestière, emmental, avocat, ciboulette, saumon fumé', { photo: 'sig-norvegienne' }),
          i('Tahitienne', 14, 'Sauce forestière, emmental, camembert, cacahuète, poulet, ananas', { photo: 'sig-tahitienne' }),
          i('Bianca', 14, 'Sauce forestière, emmental, mozzarella, crème balsamique. Après cuisson : tomate cerise, roquette, sauce pistou', { photo: 'sig-bianca' }),
        ],
      },
      {
        title: 'Base tomate',
        items: [
          i('Végétarienne', 12, 'Tomate, emmental, poivron, aubergine, courgette', { photo: 'sig-vegetarienne' }),
          i('Chorizo', 12, 'Tomate, emmental, mozzarella, poivron, chorizo', { photo: 'sig-chorizo' }),
          i('Américaine', 13, 'Tomate, emmental, mozzarella, poulet, sauce barbecue, bacon', { photo: 'sig-americaine' }),
          i('Hawaïenne', 14, 'Tomate, emmental, mozzarella, jambon, piment jalapeños, ananas caramélisé', { photo: 'sig-hawaienne' }),
          i('Boursin', 12, 'Tomate, viande hachée, olive, boursin', { photo: 'sig-boursin' }),
        ],
      },
    ],
  },
  {
    id: 'baguettes',
    label: 'Pizz’baguettes',
    photo: 'baguettes',
    photoAlt: 'Pizzas allongées gratinées, façon baguette',
    groups: [
      {
        title: 'Base tomate',
        items: [
          i('Aubergine', 6, 'Sauce tomate, emmental, mozzarella, aubergine'),
          i('4 fromages', 6.5, 'Sauce tomate, emmental, mozzarella, chèvre, roquefort'),
          i('Viande hachée', 7, 'Sauce tomate, emmental, viande hachée, poivron, sauce algérienne'),
          i('Thon', 7, 'Sauce tomate, emmental, oignon rouge, thon'),
          i('Barbecue', 6.5, 'Sauce tomate, emmental, mozzarella, sauce barbecue'),
        ],
      },
      {
        title: 'Base crème',
        items: [
          i('Jambon, champignons et pommes de terre', 7, 'Crème fraîche, emmental, jambon, champignon, pommes de terre'),
          i('Kebab et poulet', 7, 'Crème fraîche, emmental, mozzarella, oignon rouge, kebab, poulet'),
          i('Chèvre miel', 7, 'Crème fraîche, emmental, chèvre, miel'),
          i('Poulet curry', 7, 'Crème fraîche, emmental, poulet, sauce curry'),
          i('Boursin, poulet et poivron', 8, 'Crème fraîche, boursin, poulet, poivron'),
        ],
      },
    ],
  },
  {
    id: 'desserts',
    label: 'Desserts',
    photo: 'tiramisu',
    photoAlt: 'Part de tiramisu saupoudrée de cacao',
    groups: [
      {
        title: 'Au Nutella',
        note: 'En pizza ou en pizz’baguette',
        items: [
          i('Nutella', 6),
          i('Nutella, cacahuète et noix de coco', 6),
          i('Nutella banane', 6),
          i('Nutella poire', 6),
          i('Nutella M&M’s', 6),
          i('Nutella spéculoos', 6),
        ],
      },
      { title: 'À la cuillère', items: [i('Tiramisu', 3), i('Tarte Daim', 3)] },
    ],
  },
  {
    id: 'boissons',
    label: 'Boissons',
    photo: 'cola',
    photoAlt: 'Verre de cola glacé',
    groups: [
      {
        title: 'Au frais',
        items: [
          i('Canettes', 2, 'Coca, Coca Cherry, Coca Zéro, Oasis Tropical, Fanta Orange, Fanta Citron, Ice Tea, Orangina, Red Bull, Perrier, Pepsi, Eau, Liptonic, Fustea'),
          i('Verres', 2, 'Coca, Fanta Orange'),
          i('Bouteilles', 3, 'Coca, Oasis Tropical, Fanta Orange, Québec, Selecto, Orangina, Eau'),
        ],
      },
    ],
  },
  {
    id: 'supplements',
    label: 'Suppléments',
    photo: 'fondu',
    photoAlt: 'Fromage fondu étiré',
    groups: [
      {
        title: 'Bordino',
        note: 'On garnit l’intérieur des bords de la pizza',
        items: [
          i('Crème mozzarella', 2),
          i('Crème roquefort', 2),
          i('Crème chèvre', 2),
          i('Crème Boursin', 2),
          i('Crème reblochon', 2),
        ],
      },
      {
        title: 'En plus sur la pizza',
        items: [
          i('Légumes et ingrédients', 1.5, 'Champignon, roquette, courgette, oignon, olive noire, piment jalapeños, poivron, pomme de terre, ananas, tomate fraîche, miel'),
          i('Fromages', 1.5, 'Chèvre, mozzarella, reblochon, camembert, cheddar'),
          i('Viandes', 2, 'Jambon, merguez, bacon, poulet, kebab, chorizo, viande hachée'),
          i('Poissons', 2, 'Saumon fumé, fruits de mer, thon'),
          i('Sauces', 1, 'Algérienne, barbecue, curry'),
          i('Cacahuètes et amandes', 1.5),
        ].map((item) => ({ ...item, photo: 'garniture' })),
      },
    ],
  },
]

export const formulas = [
  { count: 3, name: 'pizzas fromage', price: 14 },
  { count: 3, name: 'pizzas classiques au choix', price: 27 },
  { count: 3, name: 'pizzas signatures au choix', price: 34 },
  { count: 3, name: 'pizzas Bordino au choix', price: 34 },
]

export const promos = [
  { buy: '3 pizzas achetées', get: 'une bouteille de Coca offerte' },
  { buy: '4 pizzas achetées', get: 'une cinquième pizza fromage offerte' },
]

export const formatPrice = (n: number) => (Number.isInteger(n) ? `${n}` : n.toFixed(2).replace('.', ','))
