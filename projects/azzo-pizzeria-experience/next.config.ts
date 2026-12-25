import type { NextConfig } from 'next'

/**
 * Site AZZO PIZZERIA (remplace le site statique précédent).
 * Comme le précédent, il reste hors des moteurs de recherche tant qu'il n'a pas son nom de domaine
 * officiel (NEXT_PUBLIC_SITE_INDEXABLE=true pour l'ouvrir à l'indexation).
 */
const indexable = process.env.NEXT_PUBLIC_SITE_INDEXABLE === 'true'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  ...(indexable ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [384, 640, 828, 1080, 1440, 1920, 2048],
    imageSizes: [96, 160, 240, 320],
    qualities: [70, 80, 90],
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  // addresses of the previous static site keep working
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/mentions-legales.html', destination: '/mentions-legales', permanent: true },
      { source: '/confidentialite.html', destination: '/confidentialite', permanent: true },
      { source: '/site.webmanifest', destination: '/manifest.webmanifest', permanent: true },
      { source: '/assets/og-image.jpg', destination: '/img/og-devanture.jpg', permanent: true },
      { source: '/assets/apple-touch-icon.png', destination: '/apple-icon.jpg', permanent: true },
      { source: '/assets/icon-512.png', destination: '/icon.jpg', permanent: true },
    ]
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/film/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/sprites/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  },
}

export default nextConfig
