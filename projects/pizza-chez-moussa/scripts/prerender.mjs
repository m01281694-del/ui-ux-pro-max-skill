// Génère le HTML complet au build : contenu lisible par Google et sans JavaScript.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { render, business, menu } from '../.ssr/entry-server.js'

const SITE_URL = (process.env.SITE_URL ?? 'https://pizza-chez-moussa.vercel.app').replace(/\/$/, '')
const dist = new URL('../dist/', import.meta.url)
const assets = await readdir(new URL('assets/', dist))
const fonts = assets.filter((f) => /^(rozha-one-latin-400|hanken-grotesk-latin-wght)-normal.*\.woff2$/.test(f))
if (fonts.length !== 2) throw new Error(`Polices à précharger introuvables : ${fonts}`)

const ld = {
  '@context': 'https://schema.org',
  '@type': 'Restaurant',
  '@id': `${SITE_URL}/#restaurant`,
  name: business.name,
  url: `${SITE_URL}/`,
  telephone: '+33491515288',
  image: [`${SITE_URL}/img/photo/enseigne.webp`, `${SITE_URL}/og.jpg`],
  servesCuisine: 'Pizza',
  priceRange: '€',
  currenciesAccepted: 'EUR',
  address: { '@type': 'PostalAddress', streetAddress: business.street, postalCode: business.postalCode, addressLocality: business.city, addressCountry: 'FR' },
  ...(business.hours.text && {
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: business.hours.opens,
      closes: business.hours.closes,
    },
  }),
  hasMap: business.mapsUrl,
  sameAs: business.socials.map((s) => s.url),
  hasMenu: {
    '@type': 'Menu',
    name: 'La carte',
    inLanguage: 'fr',
    hasMenuSection: menu.map((c) => ({
      '@type': 'MenuSection',
      name: c.label,
      hasMenuSection: c.groups.map((g) => ({
        '@type': 'MenuSection',
        name: g.title,
        hasMenuItem: g.items.map((i) => ({
          '@type': 'MenuItem',
          name: i.name,
          ...(i.desc && { description: i.desc }),
          offers: { '@type': 'Offer', price: i.price.toFixed(2), priceCurrency: 'EUR' },
        })),
      })),
    })),
  },
}
const head = [
  ...fonts.map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`),
  // Première image du hero, dans la bonne définition : c'est elle qui fait le LCP.
  '<link rel="preload" href="/hero/d/01.webp" as="image" fetchpriority="high" media="(min-width: 700px) and (min-height: 700px)" />',
  '<link rel="preload" href="/hero/m/01.webp" as="image" fetchpriority="high" media="not all and (min-width: 700px) and (min-height: 700px)" />',
  `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
].join('\n    ')

const file = new URL('index.html', dist)
let html = await readFile(file, 'utf8')
// Feuille de style intégrée à la page : une requête bloquante de moins avant le premier affichage.
const css = assets.find((f) => f.endsWith('.css'))
const link = html.match(/<link rel="stylesheet"[^>]*>/)?.[0]
if (!css || !link) throw new Error('Feuille de style introuvable')
const styles = await readFile(new URL(`assets/${css}`, dist), 'utf8')
html = html.replace(link, () => `<style>${styles}</style>`)
for (const mark of ['<!--head-->', '<!--app-->']) if (!html.includes(mark)) throw new Error(`${mark} absent`)
html = html.replace('<!--head-->', () => head).replace('<!--app-->', () => render()).replaceAll('%SITE_URL%', SITE_URL)
await writeFile(file, html)
await writeFile(new URL('robots.txt', dist), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
await writeFile(
  new URL('sitemap.xml', dist),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE_URL}/</loc></url></urlset>\n`,
)
console.log(`prerender : ${(html.length / 1024).toFixed(0)} Ko`)
