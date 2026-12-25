import type { MetadataRoute } from 'next'
import { SITE } from '@/data/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.shortName,
    description: SITE.tagline,
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0806',
    theme_color: '#0a0806',
    lang: 'fr',
    icons: [{ src: '/img/logo.jpg', sizes: '234x234', type: 'image/jpeg' }],
  }
}
