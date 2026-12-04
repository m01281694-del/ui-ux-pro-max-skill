import type { Metadata } from "next";

/** Image de partage par défaut (1200 × 630), générée par scripts/make-og-image.mjs. */
export const DEFAULT_SHARE_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: "ZD AUTO — rachat de véhicules à Marseille, quel que soit l'état" };

/**
 * Open Graph + Twitter Card complets pour une page.
 * Next.js remplace (sans fusion) l'objet openGraph d'un parent : chaque page redéclare donc l'image.
 */
export function social(path: string, title: string, description: string, image: { url: string; width?: number; height?: number; alt?: string } = DEFAULT_SHARE_IMAGE): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: { type: "website", locale: "fr_FR", siteName: "ZD AUTO", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}
