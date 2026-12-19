/** Informations de marque confirmées et URL publique du site. */
export const BRAND = {
  name: "ZD AUTO",
  tagline: "On rachète tout",
  activity: "Rachat de véhicules, quel que soit leur état",
  area: "Marseille et les Bouches-du-Rhône",
} as const;

/** États de véhicules rachetés (ZD AUTO : « il rachète tout »). */
export const CONDITIONS = ["Accidentée", "En panne", "À réparer", "Ancienne", "Fort kilométrage", "En bon état"] as const;

/** URL publique (sans / final). À définir via SITE_URL en production. */
export function siteUrl(): string {
  const raw = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

export function absoluteUrl(path = "/"): string {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}
