import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { SmoothScroll } from '@/components/providers/SmoothScroll'
import { Cursor } from '@/components/ui/Cursor'
import { INDEXABLE, SITE, SITE_URL } from '@/data/site'
import './globals.css'
import { MENU, type CategoryId } from '@/data/menu'

const bodoni = localFont({
  src: [
    { path: './fonts/bodoni-moda-normal.woff2', style: 'normal', weight: '400 900' },
    { path: './fonts/bodoni-moda-italic.woff2', style: 'italic', weight: '400 900' },
  ],
  variable: '--font-bodoni',
  display: 'swap',
  // names here are written unquoted by next/font: keep them valid identifiers (no « Bodoni 72 »)
  fallback: ['Didot', 'Georgia', 'serif'],
})

const manrope = localFont({
  src: './fonts/manrope-normal.woff2',
  variable: '--font-manrope',
  weight: '200 800',
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
})

// In the display face the bars of the € are hairlines and the sign reads as a « C » (« 9 C »).
// This face holds only U+20AC, cut from Manrope (1 kB, wght 200–800): every € on the site stays clearly a euro sign.
const euroSign = localFont({
  src: './fonts/manrope-euro.woff2',
  variable: '--font-euro',
  weight: '200 800',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+20AC' }],
})

const description = `Pizzas généreuses et croustillantes aux Pennes-Mirabeau, ${SITE.address.street}. Ouvert ${SITE.hours.days} de 17h à 23h, à emporter ou en livraison dès ${SITE.delivery.minimum} €. ${SITE.phones[0].display}.`

// Official address when known, otherwise the Vercel production address, otherwise local.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
const base = SITE_URL || (vercelUrl ? `https://${vercelUrl}` : 'http://localhost:3000')

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: {
    default: `${SITE.name} | Pizzas à emporter et en livraison aux Pennes-Mirabeau`,
    template: `%s | ${SITE.name}`,
  },
  description,
  applicationName: SITE.name,
  robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false, googleBot: { index: false, follow: false } },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    siteName: SITE.name,
    title: `${SITE.name} — ${SITE.slogan}`,
    description,
    // real photo of the shop, as on the previous site
    images: [{ url: '/img/og-devanture.jpg', width: 1080, height: 567, alt: 'Devanture d’AZZO PIZZERIA aux Pennes-Mirabeau, de nuit' }],
  },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: true },
  other: { 'geo.region': 'FR-13', 'geo.placename': SITE.address.city },
}

export const viewport: Viewport = {
  themeColor: '#0a0806',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
}

const MENU_SECTIONS: { name: string; category: CategoryId }[] = [
  { name: 'Pizzas sauce tomate', category: 'tomate' },
  { name: 'Pizzas crème fraîche', category: 'creme' },
  { name: 'Boissons', category: 'boissons' },
  { name: 'Desserts', category: 'desserts' },
]
const publicBase = base.startsWith('http://localhost') ? '' : base

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  name: SITE.name,
  slogan: SITE.slogan,
  description: 'Pizzeria aux Pennes-Mirabeau : pizzas sauce tomate et crème fraîche, à emporter ou en livraison, tous les soirs de 17h à 23h.',
  servesCuisine: ['Pizza', 'Italienne'],
  priceRange: '€',
  currenciesAccepted: 'EUR',
  telephone: SITE.phones[0].tel,
  contactPoint: SITE.phones.map((p) => ({ '@type': 'ContactPoint', telephone: p.tel, contactType: 'commandes', availableLanguage: 'French' })),
  address: {
    '@type': 'PostalAddress',
    streetAddress: SITE.address.street,
    postalCode: SITE.address.postalCode,
    addressLocality: SITE.address.city,
    addressRegion: SITE.address.region,
    addressCountry: SITE.address.country,
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: SITE.hours.opens,
      closes: SITE.hours.closes,
    },
  ],
  acceptsReservations: false,
  hasMenu: {
    '@type': 'Menu',
    name: 'La carte AZZO',
    hasMenuSection: MENU_SECTIONS.map((s) => ({
      '@type': 'MenuSection',
      name: s.name,
      hasMenuItem: MENU.filter((m) => m.category === s.category).map((m) => ({
        '@type': 'MenuItem',
        name: m.name,
        ...(m.description ? { description: m.description } : {}),
        offers: { '@type': 'Offer', price: (m.price / 100).toFixed(2), priceCurrency: 'EUR' },
      })),
    })),
  },
  sameAs: [SITE.instagram.url],
  ...(publicBase ? { url: publicBase, image: `${publicBase}/img/og-devanture.jpg` } : {}),
}

// Skip the opening title card before first paint on repeat visits / reduced motion (no flash).
const introScript = `try{if(sessionStorage.getItem('azzo-intro-vu')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.intro='skip'}catch(e){}`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${bodoni.variable} ${manrope.variable} ${euroSign.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <a
          href="#contenu"
          className="sr-only z-[400] rounded-full bg-cream px-5 py-3 font-bold text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Aller au contenu
        </a>
        <SmoothScroll />
        <Cursor />
        {children}
      </body>
    </html>
  )
}
