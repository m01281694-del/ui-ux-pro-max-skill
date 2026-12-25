import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { Confort } from '@/components/animations/Confort'
import { Curseur } from '@/components/animations/Curseur'
import { Fenetres } from '@/components/forms/Fenetres'
import { site } from '@/data/site'
import { Entete } from '@/sections/Entete'
import { Pied } from '@/sections/Pied'
import './globals.css'

const texte = localFont({ src: '../fonts/inter.woff2', weight: '100 900', variable: '--police-texte' })
const titre = localFont({ src: '../fonts/space-grotesk.woff2', weight: '300 700', variable: '--police-titre' })

const description = 'Pièces automobiles neuves et d’occasion, véhicules d’occasion toutes marques. De la pièce au véhicule, nous avons la solution.'
export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000'),
  title: { default: `${site.nom} | Pièces et véhicules d’occasion`, template: `%s | ${site.nom}` },
  description,
  openGraph: { type: 'website', locale: 'fr_FR', siteName: site.nom, description },
  robots: site.indexable ? undefined : { index: false, follow: false },
}
export const viewport: Viewport = { themeColor: '#080808', colorScheme: 'dark' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${texte.variable} ${titre.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <a className="skip-link" href="#contenu">Aller au contenu</a>
        <Confort>
          <Entete />
          <main id="contenu">{children}</main>
          <Pied />
          <Fenetres />
        </Confort>
        <Curseur />
        {site.maquette && <div className="demo-ribbon"><span className="demo-ribbon__dot" />Maquette de démonstration</div>}
      </body>
    </html>
  )
}
