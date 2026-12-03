import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { BRAND, siteUrl } from "@/lib/site";
import "@/styles/globals.css";
import "@/styles/premium.css";

const archivo = localFont({
  src: "./fonts/archivo-wdth.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  fallback: ["Arial Narrow", "Arial", "sans-serif"],
});

const inter = localFont({
  src: "./fonts/inter-wght.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Arial", "sans-serif"],
});

export const viewport: Viewport = {
  themeColor: "#08090B",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  // L'indexation reste désactivée tant que le propriétaire ne l'a pas activée dans /admin/parametres.
  let indexing = false;
  try {
    indexing = (await getSettings(await getDb())).seo.indexing;
  } catch {
    indexing = false;
  }
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: `${BRAND.name} — Achat et revente de véhicules à Marseille`,
      template: `%s | ${BRAND.name}`,
    },
    description:
      "DZ AUTO, achat et revente de véhicules automobiles à Marseille et dans ses environs. Découvrez les véhicules disponibles et contactez-nous.",
    applicationName: BRAND.name,
    robots: indexing ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { type: "website", locale: "fr_FR", siteName: BRAND.name },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

/**
 * Script critique (avant le premier rendu) :
 * - ajoute la classe `js` (les apparitions au défilement ne masquent rien sans JavaScript) ;
 * - décide si l'introduction cinématique est jouée (une fois par session, jamais en mouvement réduit) ;
 * - filet de sécurité : si le JavaScript du site ne démarre pas, tout redevient visible.
 */
const BOOT = `(function(){var d=document.documentElement;d.classList.add('js');try{var r=matchMedia('(prefers-reduced-motion: reduce)').matches;if(!r&&location.pathname==='/'&&!sessionStorage.getItem('dz-intro'))d.classList.add('intro-on')}catch(e){}setTimeout(function(){if(!d.classList.contains('ready')){d.classList.remove('js','intro-on')}},5000)})();`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="fr" className={`${archivo.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
