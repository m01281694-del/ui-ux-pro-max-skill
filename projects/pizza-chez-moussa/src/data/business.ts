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
  /** Horaires de la fiche Google (décembre 2026). Mettre text à null pour afficher « Appelez-nous ». */
  hours: { text: 'Tous les jours, de 12h à minuit.' as string | null, opens: '12:00', closes: '00:00' },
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
