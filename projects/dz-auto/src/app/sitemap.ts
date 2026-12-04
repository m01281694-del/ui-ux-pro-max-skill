import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

/** ZD AUTO rachète des véhicules : le site met en avant l'estimation, pas un catalogue de vente. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/estimation"), changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/a-propos"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/contact"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/mentions-legales"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/politique-de-confidentialite"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/conditions-generales-utilisation"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
