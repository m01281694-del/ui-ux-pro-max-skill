/** Informations de marque confirmées et URL publique du site. */
export const BRAND = {
  name: "DZ AUTO",
  tagline: "Drive the experience",
  activity: "Achat et revente de véhicules automobiles",
  area: "Marseille et ses environs",
} as const;

/** URL publique (sans / final). À définir via SITE_URL en production. */
export function siteUrl(): string {
  const raw = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

export function absoluteUrl(path = "/"): string {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}
