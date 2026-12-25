import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { SmoothScroll } from '@/components/providers/SmoothScroll'
import { Cursor } from '@/components/ui/Cursor'
import { INDEXABLE, SITE, SITE_URL } from '@/data/site'
import './globals.css'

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

const description = `Pizzas généreuses et croustillantes aux Pennes-Mirabeau, ${SITE.address.street}. Ouvert ${SITE.hours.days} de 17h à 23h, à emporter ou en livraison dès ${SITE.delivery.minimum} €. ${SITE.phones[0].display}.`

// Official address when known, otherwise the Vercel production address, otherwise local.
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
const base = SITE_URL || (vercelUrl ? `https://${vercelUrl}` : 'http://localhost:3000')

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: {
    default: `${SITE.name} — Pizzeria aux Pennes-Mirabeau | ${SITE.slogan}`,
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
    images: [{ url: '/img/film-poster.jpg', width: 1280, height: 731, alt: 'Pizza garnie sur une ardoise (image du film, générée par IA)' }],
  },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: true },
}

export const viewport: Viewport = {
  themeColor: '#0a0806',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  name: SITE.name,
  slogan: SITE.slogan,
  servesCuisine: ['Pizza', 'Italienne'],
  priceRange: '€',
  telephone: SITE.phones[0].tel,
  address: {
    '@type': 'PostalAddress',
    streetAddress: SITE.address.street,
    postalCode: SITE.address.postalCode,
    addressLocality: SITE.address.city,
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
  acceptsReservations: 'False',
  sameAs: [SITE.instagram.url],
  ...(SITE_URL ? { url: SITE_URL, image: `${SITE_URL}/img/vegetarienne.jpg` } : {}),
}

// Skip the opening title card before first paint on repeat visits / reduced motion (no flash).
const introScript = `try{if(sessionStorage.getItem('azzo-intro-vu')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.intro='skip'}catch(e){}`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${bodoni.variable} ${manrope.variable}`} suppressHydrationWarning>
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
