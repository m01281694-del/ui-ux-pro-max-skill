import type { MetadataRoute } from 'next'
import { site } from '@/data/site'
/** L'exploration reste permise : c'est la balise noindex qui écarte la maquette des résultats. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, ...(site.indexable && process.env.VERCEL_PROJECT_PRODUCTION_URL && { sitemap: `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/sitemap.xml` }) }
}
