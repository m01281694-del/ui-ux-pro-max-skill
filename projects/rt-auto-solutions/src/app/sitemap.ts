import type { MetadataRoute } from 'next'
import { services, site } from '@/data/site'
import { vehicules } from '@/data/vehicules'
export default function sitemap(): MetadataRoute.Sitemap {
  const base = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'localhost'}`
  if (!site.indexable) return []
  return ['', '/vehicules', ...(services.estimation.actif ? ['/estimation'] : []), ...vehicules.filter((v) => !v.exemple).map((v) => `/vehicules/${v.slug}`)].map((u) => ({ url: base + u }))
}
