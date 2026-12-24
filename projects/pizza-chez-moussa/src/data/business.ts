/** Informations de l'établissement. Un seul endroit à modifier. */
export const business = {
  name: 'Pizza chez Moussa',
  street: '129 avenue de Saint-Antoine',
  postalCode: '13015',
  city: 'Marseille',
  phoneDisplay: '04 91 51 52 88',
  phoneHref: 'tel:+33491515288',
  mapsUrl: 'https://maps.app.goo.gl/SrEY9V9XR2XAX7HG6',
  directionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=Pizza+chez+Moussa%2C+129+avenue+de+Saint-Antoine%2C+13015+Marseille',
  mapsEmbedUrl:
    'https://www.google.com/maps?q=Pizza+chez+Moussa%2C+129+avenue+de+Saint-Antoine%2C+13015+Marseille&hl=fr&z=16&output=embed',
  rating: { value: '4,8', count: 173 },
  /**
   * HORAIRES À CONFIRMER PAR LE RESTAURANT AVANT PUBLICATION.
   * L'ancien site affiche « tous les jours de 10h30 à 02h00 ». Une fois confirmés, remplacer null
   * par le texte voulu, par exemple : 'Tous les jours, de 10h30 à 2h'.
   */
  hours: null as string | null,
  socials: [
    { label: 'Instagram', url: 'https://www.instagram.com/pizzachezmoussa' },
    { label: 'TikTok', url: 'https://www.tiktok.com/@pizzachezmoussa' },
    { label: 'Snapchat', url: 'https://www.snapchat.com/add/pizzachezmoussa' },
    { label: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61571026723751' },
  ],
  legal: {
    company: 'Pizza chez Moussa, SAS au capital de 1 000 €',
    registration: '938 671 708 R.C.S. Marseille',
    vat: 'FR85938671708',
    email: 'pizzachezmoussa@gmail.com',
    host: 'Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis',
  },
} as const

export const nav = [
  { label: 'Accueil', id: 'accueil' },
  { label: 'La carte', id: 'carte' },
  { label: 'Nos signatures', id: 'signatures' },
  { label: 'Notre savoir-faire', id: 'savoir-faire' },
  { label: 'Galerie', id: 'galerie' },
  { label: 'Nous trouver', id: 'nous-trouver' },
] as const
