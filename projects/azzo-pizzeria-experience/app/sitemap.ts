import type { MetadataRoute } from 'next'
import { INDEXABLE, SITE_URL } from '@/data/site'

export default function sitemap(): MetadataRoute.Sitemap {
  if (!INDEXABLE || !SITE_URL) return []
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/mentions-legales`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/confidentialite`, changeFrequency: 'yearly', priority: 0.2 },
  ]
}
