/**
 * Informations réelles de l'établissement (source : site AZZO PIZZERIA actuel, _build/build.py).
 * Ne rien inventer ici : toute donnée inconnue reste vide et s'affiche « [À compléter : …] ».
 */

export const SITE = {
  name: 'AZZO PIZZERIA',
  shortName: 'AZZO',
  slogan: "Le goût de l'Italie à chaque bouchée.",
  tagline: 'Des pizzas généreuses et croustillantes, à savourer tous les soirs.',
  everyPizza: 'Toutes nos pizzas sont composées d’olives dénoyautées et d’origan.',
  supplement: 'Supplément ingrédient : 1 €.',
  pricesNote: 'Prix en euros TTC. Allergènes : renseignez-vous auprès de l’équipe au moment de votre commande.',
  alcoholNotice:
    "L'abus d'alcool est dangereux pour la santé, à consommer avec modération. Vente d'alcool interdite aux mineurs.",
  address: {
    street: '159 avenue François-Mitterrand',
    postalCode: '13170',
    city: 'Les Pennes-Mirabeau',
    department: 'Bouches-du-Rhône',
    region: "Provence-Alpes-Côte d'Azur",
    country: 'FR',
  },
  /** Présentation reprise du site précédent (pied de page, fiche Google). */
  about: 'Pizzeria à emporter et en livraison aux Pennes-Mirabeau (13170), Bouches-du-Rhône. Pizzas sauce tomate et crème fraîche, tous les soirs de 17h à 23h.',
  phones: [
    { display: '04 58 28 73 42', tel: '+33458287342' },
    { display: '06 51 42 25 91', tel: '+33651422591' },
  ],
  hours: { days: '7j/7', opens: '17:00', closes: '23:00', label: '17h – 23h' },
  delivery: { minimum: 16 },
  instagram: { handle: '@azzopizzeria', url: 'https://www.instagram.com/azzopizzeria/' },
} as const

export const ADDRESS_LINE = `${SITE.address.street}, ${SITE.address.postalCode} ${SITE.address.city}`

const mapQuery = encodeURIComponent(`AZZO PIZZERIA, ${ADDRESS_LINE}`)
export const MAPS = {
  /** Itinéraire : simple lien vers Google Maps. */
  directions: `https://www.google.com/maps/search/?api=1&query=${mapQuery}`,
  /** Carte intégrée : chargée uniquement après un clic de l'utilisateur. */
  embed: `https://www.google.com/maps?q=${mapQuery}&output=embed`,
  consent:
    'La carte est fournie par Google Maps : en l’affichant, vous acceptez le chargement de contenus Google, susceptibles de déposer des cookies.',
} as const

/** Offres communiquées par l'établissement (texte exact, aucune remise automatique). */
export const OFFERS = [
  {
    id: 'coca',
    count: 3,
    title: '3 pizzas achetées',
    reward: '1 bouteille de Coca‑Cola offerte',
    note: '',
  },
  {
    id: 'pizza',
    count: 10,
    title: '10 pizzas achetées',
    reward: '1 pizza gratuite au choix',
    note: 'Sauf pizza du mois.',
  },
] as const

/**
 * Mentions légales : à compléter par l'établissement. Une valeur vide s'affiche
 * « [À compléter : …] » ; ne jamais y mettre une donnée supposée.
 */
export const LEGAL = {
  denomination: '',
  forme: '',
  capital: '',
  siege: '',
  siren: '',
  siret: '',
  rcs: '',
  tva: '',
  email: '',
  directeur: '',
  hebergeurNom: '',
  hebergeurAdresse: '',
  hebergeurTel: '',
  creditsPhotos: '',
} as const

/** Adresse publique du site, si connue (laisser vide sinon). */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? ''

/** Indexation : désactivée tant que ce site n'est pas l'adresse officielle. */
export const INDEXABLE = process.env.NEXT_PUBLIC_SITE_INDEXABLE === 'true'

/** Commande en ligne : non activée (aucun service de commande ni de paiement configuré). */
export const ORDERING_ENABLED = process.env.NEXT_PUBLIC_ORDERING_ENABLED === 'true'
